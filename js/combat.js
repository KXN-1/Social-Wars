// combat.js — Núcleo del ataque: inicio, despliegue, bombardeo aéreo, derrumbe de edificios, cámara lenta,
// fin del combate con estrellas, botín, trofeos y avance de campaña.
import { CONFIG, BUILDINGS, TROOPS, SCALE } from './data.js';
import { state, addRes, addXp, incStat, bestLevelOf, lootBonus, troopDamageBonus } from './state.js';
import { battle, spawnUnit, rebuildNav, updateUnits, updateTurrets, updateProjectiles, countable, isDecor, explosion } from './combat-ai.js';
import { initWaves, updateWaves, rebuildNoDeploy, wavesPending } from './waves.js';
import { rerollEnemies } from './enemy.js';
import { burstParticles, spawnParticle, addDecal, clearParticles } from './fx/particles.js';
import { addShake } from './render/isometric.js';
import { emit, on } from './utils.js';
import { sfx } from './audio.js';

const N = CONFIG.gridSize;

/** Empieza un ataque contra un campamento generado. */
export function startBattle(enemy) {
  clearParticles();
  Object.assign(battle, {
    active: true, ended: false, result: null, enemy, elapsed: 0,
    timeLeft: CONFIG.attackSeconds, timeScale: 1, slowmo: 0,
    buildings: enemy.buildings.map((b) => ({ ...b })),
    units: [], projectiles: [], beams: [], unitId: 1,
    armyAtStart: { ...state.army }, reserve: { ...state.army },
    troopLvl: Math.max(1, bestLevelOf('training')), dmgBonus: troopDamageBonus(),
    airstrikes: bestLevelOf('helipad') > 0 ? 1 : 0, strike: null,
    deployed: 0, hqDown: false, boss: null,
  });
  battle.total = battle.buildings.filter(countable).length;
  battle.selected = firstAvailable();
  rebuildNav();
  rebuildNoDeploy();
  initWaves(enemy);
  emit('battleStart');
}

function firstAvailable() {
  return Object.keys(TROOPS).find((t) => battle.reserve[t] > 0) || null;
}

export function destructionPct() {
  if (!battle.total) return 100;
  return (battle.buildings.filter((b) => countable(b) && !b.alive).length / battle.total) * 100;
}

/** Despliega la tropa seleccionada: baja desde el aire con polvo al tocar suelo. */
export function deployAt(gx, gy) {
  if (!battle.active || battle.ended) return null;
  const type = battle.selected;
  if (!type || !battle.reserve[type]) return 'No te quedan tropas de ese tipo';
  const x = Math.floor(gx), y = Math.floor(gy);
  if (x < 0 || y < 0 || x >= N || y >= N) return 'Despliega dentro del mapa';
  if (battle.noDeploy[y * N + x]) return 'Demasiado cerca de las estructuras (zona roja)';
  battle.reserve[type]--;
  const u = spawnUnit(type, 'att', gx, gy, battle.troopLvl, battle.dmgBonus);
  u.jump = 40; u.jumpV = 0; u.scale = 0.8;
  burstParticles('dust', gx, gy, 5, { up: 25, spread: 0.8 });
  battle.deployed++;
  sfx(type === 'tank' ? 'engine' : 'deploy');
  if (!battle.reserve[type]) battle.selected = firstAvailable();
  emit('battleHud');
  return null;
}

/** Bombardeo del helipuerto sobre (gx, gy): un helicóptero cruza y suelta bombas. */
export function callAirstrike(gx, gy) {
  if (!battle.active || battle.ended || battle.airstrikes <= 0) return 'No hay bombardeo disponible';
  battle.airstrikes--;
  battle.strike = { x: gx, y: gy, t: 0, hx: gx - 14, dropped: 0 };
  sfx('heli');
  emit('battleHud');
  return null;
}

function updateAirstrike(dt) {
  const s = battle.strike;
  if (!s) return;
  s.t += dt;
  s.hx += dt * 11;
  if (s.t > 1.1 && s.dropped < 4 && s.t > 1.1 + s.dropped * 0.15) {
    s.dropped++;
    const ox = (Math.random() - 0.5) * 2.2, oy = (Math.random() - 0.5) * 2.2;
    const lvl = bestLevelOf('helipad');
    const dmg = BUILDINGS.helipad.airstrike * Math.pow(SCALE.damage, lvl - 1) / 2;
    explosion(s.x + ox, s.y + oy, 1.6, () => dmg, 'att');
  }
  if (s.t > 3) battle.strike = null;
}

/** Edificio destruido: derrumbe con polvo, escombros, cráter y sacudida. El Cuartel General activa cámara lenta. */
on('buildingDestroyed', (b) => {
  if (!battle.active) return;
  const s = BUILDINGS[b.type].size;
  const c = { x: b.x + s / 2, y: b.y + s / 2 };
  b.collapseT = 0;
  burstParticles('dust', c.x, c.y, 10 + s * 6, { spread: s, up: 40 });
  burstParticles('debris', c.x, c.y, 6 + s * 4, { spread: s, up: 150, z: 20 });
  burstParticles('blacksmoke', c.x, c.y, 3 + s, { spread: s * 0.5, up: 20, z: 20 });
  spawnParticle('flash', c.x, c.y, { z: 20 });
  addDecal('crater', c.x, c.y, s * 0.8);
  addShake(2 + s * 2);
  sfx(b.type === 'barrier' ? 'hit' : 'collapse');
  if (b.type === 'hq') { battle.hqDown = true; battle.slowmo = 1.2; }
  rebuildNav();
  rebuildNoDeploy();
  emit('battleHud');
});

/** Humo y fuego en edificios dañados. */
function damageFx(dt) {
  for (const b of battle.buildings) {
    if (isDecor(b)) continue;
    if (b.collapseT !== undefined) b.collapseT += dt;
    if (!b.alive || b.hp > b.maxHp * 0.5) continue;
    const s = BUILDINGS[b.type].size;
    if (Math.random() < dt * 3) spawnParticle(b.hp < b.maxHp * 0.25 ? 'blacksmoke' : 'smoke', b.x + s / 2, b.y + s / 2, { z: 30 });
    if (b.hp < b.maxHp * 0.25 && Math.random() < dt * 6) spawnParticle('fire', b.x + s / 2 + (Math.random() - 0.5) * s * 0.6, b.y + s / 2, { z: 20 });
  }
}

/** Avanza la simulación dt segundos reales. Devuelve el dt escalado (para partículas). */
export function updateBattle(dt) {
  if (!battle.active) return dt;
  battle.slowmo = Math.max(0, battle.slowmo - dt);
  battle.timeScale = battle.slowmo > 0 ? 0.3 : 1;
  const sdt = dt * battle.timeScale;
  if (battle.ended) { updateProjectiles(sdt); return sdt; }
  battle.elapsed += dt;
  battle.timeLeft -= dt;
  updateWaves(sdt, battle.elapsed);
  updateUnits(sdt);
  updateTurrets(sdt);
  updateProjectiles(sdt);
  updateAirstrike(sdt);
  damageFx(sdt);
  checkEnd();
  return sdt;
}

function checkEnd() {
  const attackersAlive = battle.units.some((u) => u.team === 'att' && u.alive);
  const reserveLeft = Object.values(battle.reserve).some((v) => v > 0);
  const lost = battle.deployed > 0 && !attackersAlive && !reserveLeft;
  const won = destructionPct() >= 100 && (!battle.enemy.boss || (!wavesPending() && !battle.units.some((u) => u.boss && u.alive)));
  if (won || battle.timeLeft <= 0 || lost) endBattle();
}

/** Termina el ataque: estrellas, botín, XP, trofeos y campaña. */
export function endBattle() {
  if (!battle.active || battle.ended) return;
  battle.ended = true;
  const pct = Math.floor(destructionPct());
  const bossOk = !battle.enemy.boss || (battle.boss && !battle.boss.alive);
  const stars = (pct >= 50 ? 1 : 0) + (battle.hqDown ? 1 : 0) + (pct >= 100 && bossOk ? 1 : 0);
  const e = battle.enemy;
  const loot = {};
  const k = 1 + lootBonus();
  for (const r of ['money', 'rations', 'metal']) loot[r] = addRes(r, Math.floor(((e.loot[r] * pct) / 100) * k));
  const xp = Math.round(10 + pct / 2 + stars * 20 + e.level * 3);
  const trophies = stars > 0 ? Math.round((e.trophies * stars) / 3) : -Math.min(5, state.player.trophies);
  const credits = stars === 3 ? 2 : 0;
  state.player.trophies += trophies;
  state.res.credits += credits;
  addXp(xp);
  incStat('attacks');
  incStat('destroyed', battle.buildings.filter((b) => countable(b) && !b.alive).length);
  let chapterDone = false;
  if (stars > 0) {
    incStat('wins');
    state.campaign = Math.max(state.campaign, e.level + 1);
    if (e.chapter !== null && e.chapter === state.campaignDone) { state.campaignDone++; chapterDone = true; }
  }
  if (stars === 3) incStat('perfect');
  returnSurvivors();
  if (e.chapter === null) rerollEnemies();
  battle.result = { stars, pct, loot, xp, trophies, credits, win: stars > 0, chapterDone, chapter: e.chapter };
  sfx(stars > 0 ? 'victory' : 'defeat');
  emit('battleEnd', battle.result);
}

function returnSurvivors() {
  for (const [t, n] of Object.entries(battle.armyAtStart)) state.army[t] -= n;
  for (const [t, n] of Object.entries(battle.reserve)) state.army[t] += n;
  for (const u of battle.units) if (u.team === 'att' && u.alive) state.army[u.type]++;
  battle.reserve = {};
  emit('army');
}

export function exitBattle() {
  battle.active = false;
  clearParticles();
  emit('battleExit');
}

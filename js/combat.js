// combat.js — Modo ataque: despliegue, IA de tropas, torres, proyectiles, estrellas y botín.
import { CONFIG, BUILDINGS, TROOPS, troopStats, towerStats } from './data.js';
import { state, addRes, addXp, incStat, maxBarracksLevel } from './state.js';
import { rerollEnemies } from './enemy.js';
import { emit, dist } from './utils.js';
import { sfx } from './audio.js';

/** Estado de la batalla en curso. */
export const battle = { active: false };

const N = CONFIG.gridSize;
const isUnit = (o) => o && o.team !== undefined;
const isDecor = (b) => !!BUILDINGS[b.type].decor;
/** Edificios que cuentan para el % de destrucción (ni murallas ni decoración). */
const countable = (b) => !isDecor(b) && b.type !== 'wall';

/** Empieza un ataque contra la base enemiga generada "enemy". */
export function startBattle(enemy) {
  Object.assign(battle, {
    active: true, ended: false, result: null, enemy,
    timeLeft: CONFIG.attackSeconds,
    buildings: enemy.buildings.map((b) => ({ ...b })),
    units: [], projectiles: [], effects: [],
    // El ejército guardado no se toca hasta el final: si se cierra la pestaña a mitad, no se pierden tropas
    armyAtStart: { ...state.army },
    reserve: { ...state.army },
    troopLvl: Math.max(1, maxBarracksLevel()),
    defendersLeft: enemy.defenders.slice(),
    deployed: 0, unitId: 1, thDown: false, noDeploy: null,
  });
  battle.total = battle.buildings.filter(countable).length;
  battle.selected = firstAvailable();
  rebuildNoDeploy();
  emit('battleStart');
}

/** Primer tipo de tropa que queda en reserva. */
function firstAvailable() {
  return Object.keys(TROOPS).find((t) => battle.reserve[t] > 0) || null;
}

/** Recalcula las casillas prohibidas para desplegar (1 casilla alrededor de cada edificio vivo). */
function rebuildNoDeploy() {
  const g = new Uint8Array(N * N);
  for (const b of battle.buildings) {
    if (!b.alive || isDecor(b)) continue;
    const s = BUILDINGS[b.type].size;
    for (let x = b.x - 1; x <= b.x + s; x++) {
      for (let y = b.y - 1; y <= b.y + s; y++) {
        if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = 1;
      }
    }
  }
  battle.noDeploy = g;
}

/** Porcentaje de destrucción (0–100). */
export function destructionPct() {
  if (!battle.total) return 100;
  return (battle.buildings.filter((b) => countable(b) && !b.alive).length / battle.total) * 100;
}

/** Despliega la tropa seleccionada en la casilla (gx, gy). Devuelve error o null. */
export function deployAt(gx, gy) {
  if (!battle.active || battle.ended) return null;
  const type = battle.selected;
  if (!type || !battle.reserve[type]) return 'No te quedan tropas de ese tipo';
  const x = Math.floor(gx), y = Math.floor(gy);
  if (x < 0 || y < 0 || x >= N || y >= N) return 'Despliega dentro del mapa';
  if (battle.noDeploy[y * N + x]) return 'Demasiado cerca de los edificios (zona roja)';
  battle.reserve[type]--;
  spawnUnit(type, 'att', gx, gy, battle.troopLvl);
  battle.deployed++;
  sfx('deploy');
  if (!battle.reserve[type]) battle.selected = firstAvailable();
  emit('battleHud');
  return null;
}

function spawnUnit(type, team, x, y, lvl) {
  const st = troopStats(type, lvl);
  battle.units.push({
    id: battle.unitId++, type, team, x, y, st, hp: st.hp, maxHp: st.hp,
    target: null, cd: 0, retarget: 0, alive: true, moving: false, bob: Math.random() * 6,
  });
}

/** Avanza la simulación dt segundos. */
export function updateBattle(dt) {
  if (!battle.active || battle.ended) { updateFx(dt); return; }
  battle.timeLeft -= dt;
  activateDefenders();
  for (const u of battle.units) if (u.alive) updateUnit(u, dt);
  updateTowers(dt);
  updateFx(dt);
  battle.units = battle.units.filter((u) => u.alive);
  checkEnd();
}

// ---------- IA de tropas ----------

/** Distancia de un punto a la huella rectangular de un edificio. */
function rectDist(x, y, b) {
  const s = BUILDINGS[b.type].size;
  const dx = Math.max(b.x - x, 0, x - (b.x + s));
  const dy = Math.max(b.y - y, 0, y - (b.y + s));
  return Math.hypot(dx, dy);
}

function targetPos(t) {
  if (isUnit(t)) return { x: t.x, y: t.y };
  const s = BUILDINGS[t.type].size;
  return { x: t.x + s / 2, y: t.y + s / 2 };
}

const distTo = (u, t) => (isUnit(t) ? dist(u.x, u.y, t.x, t.y) : rectDist(u.x, u.y, t));

/** Elemento más cercano de una lista. */
function nearest(u, list) {
  let best = null, bd = Infinity;
  for (const t of list) {
    const d = distTo(u, t);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

/** Elige objetivo: atacantes buscan edificios (Gigante prefiere defensas); defensores buscan atacantes. */
function findTarget(u) {
  const foes = battle.units.filter((o) => o.alive && o.team !== u.team);
  if (u.team === 'def') return nearest(u, foes);
  const close = foes.filter((o) => dist(u.x, u.y, o.x, o.y) < 3);
  if (close.length) return nearest(u, close);
  const alive = battle.buildings.filter((b) => b.alive && countable(b));
  if (u.st.prefersDefense) {
    const defs = alive.filter((b) => BUILDINGS[b.type].defense);
    if (defs.length) return nearest(u, defs);
  }
  return nearest(u, alive);
}

/** Muralla viva que ocupa la casilla (x, y), si la hay. */
function wallAt(x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  return battle.buildings.find((b) => b.alive && b.type === 'wall' && b.x === tx && b.y === ty) || null;
}

function updateUnit(u, dt) {
  u.retarget -= dt;
  if (!u.target || !u.target.alive) {
    u.target = findTarget(u);
  } else if (u.team === 'att' && !isUnit(u.target) && u.retarget <= 0) {
    // Cada medio segundo, un atacante que golpea edificios se defiende si hay enemigos muy cerca
    u.retarget = 0.5;
    const foe = nearest(u, battle.units.filter((o) => o.alive && o.team === 'def' && dist(u.x, u.y, o.x, o.y) < 3));
    if (foe) u.target = foe;
  }
  if (!u.target) { u.moving = false; return; }
  const d = distTo(u, u.target);
  if (d > u.st.range) moveUnit(u, dt);
  else attackWithCooldown(u, dt);
}

function moveUnit(u, dt) {
  const p = targetPos(u.target);
  const len = dist(u.x, u.y, p.x, p.y) || 1;
  const step = u.st.speed * dt;
  const nx = u.x + ((p.x - u.x) / len) * step;
  const ny = u.y + ((p.y - u.y) / len) * step;
  // Las murallas bloquean a los atacantes: si hay una delante, la atacan
  if (u.team === 'att' && u.target.type !== 'wall') {
    const w = wallAt(nx, ny);
    if (w) { u.target = w; u.retarget = 1.5; return; }
  }
  u.x = nx;
  u.y = ny;
  u.moving = true;
}

function attackWithCooldown(u, dt) {
  u.moving = false;
  u.cd -= dt;
  if (u.cd > 0) return;
  u.cd = 1 / u.st.attackRate;
  const t = u.target;
  if (u.st.range > 1.5) {
    const p = targetPos(t);
    fireProjectile(u.x, u.y, p.x, p.y, u.type === 'mage' ? 'magic' : 'arrow', () => hit(u.st, u.team, t, p));
    sfx(u.type === 'mage' ? 'magic' : 'arrow');
  } else {
    hit(u.st, u.team, t, targetPos(t));
    sfx('hit');
  }
}

/** Multiplicador piedra-papel-tijera. */
function bonusMult(bonus, t) {
  if (!bonus) return 1;
  if (isUnit(t)) return bonus[t.type] || 1;
  if (t.type === 'wall') return bonus.wall || 1;
  return bonus.building || 1;
}

/** Aplica el impacto de un ataque (con daño en área si la tropa tiene "splash"). */
function hit(st, team, t, p) {
  if (!st.splash) {
    if (t.alive) damage(t, st.damage * bonusMult(st.bonus, t));
    return;
  }
  battle.effects.push({ kind: 'splash', x: p.x, y: p.y, r: st.splash, t: 0, dur: 0.4 });
  const victims = battle.units.filter((o) => o.alive && o.team !== team && dist(o.x, o.y, p.x, p.y) <= st.splash);
  if (team === 'att') {
    battle.buildings.forEach((b) => { if (b.alive && !isDecor(b) && rectDist(p.x, p.y, b) <= st.splash * 0.5) victims.push(b); });
  }
  victims.forEach((v) => damage(v, st.damage * bonusMult(st.bonus, v)));
}

function damage(t, amount) {
  if (!t.alive) return;
  t.hp -= amount;
  if (t.hp > 0) return;
  t.alive = false;
  if (isUnit(t)) {
    battle.effects.push({ kind: 'puff', x: t.x, y: t.y, t: 0, dur: 0.4 });
  } else {
    const s = BUILDINGS[t.type].size;
    battle.effects.push({ kind: 'boom', x: t.x + s / 2, y: t.y + s / 2, t: 0, dur: 0.6 });
    sfx('boom');
    if (t.type === 'townhall') battle.thDown = true;
    rebuildNoDeploy();
    emit('battleHud');
  }
}

// ---------- Defensas ----------

/** Los defensores salen del cuartel enemigo cuando un atacante se acerca. */
function activateDefenders() {
  if (!battle.defendersLeft.length) return;
  const barracks = battle.buildings.find((b) => b.type === 'barracks' && b.alive);
  if (!barracks) { battle.defendersLeft = []; return; }
  const near = battle.units.some((u) => u.team === 'att' && rectDist(u.x, u.y, barracks) < 7);
  if (!near) return;
  battle.defendersLeft.forEach((type, i) => {
    spawnUnit(type, 'def', barracks.x + 1.5 + Math.cos(i) * 0.8, barracks.y + 1.5 + Math.sin(i) * 0.8,
      Math.min(5, 1 + Math.floor(battle.enemy.level / 2)));
  });
  battle.defendersLeft = [];
}

function updateTowers(dt) {
  for (const b of battle.buildings) {
    if (!b.alive || !BUILDINGS[b.type].defense) continue;
    b.cd = (b.cd || 0) - dt;
    if (b.cd > 0) continue;
    const ts = towerStats(b.level);
    const c = targetPos(b);
    const inRange = battle.units.filter((u) => u.alive && u.team === 'att' && dist(u.x, u.y, c.x, c.y) <= ts.range);
    const t = nearest({ x: c.x, y: c.y }, inRange);
    if (!t) continue;
    b.cd = 1 / ts.fireRate;
    fireProjectile(c.x, c.y, t.x, t.y, 'tower', () => damage(t, ts.damage));
    sfx('arrow');
  }
}

// ---------- Proyectiles y efectos ----------

function fireProjectile(x, y, tx, ty, kind, onHit) {
  const dur = Math.max(0.15, dist(x, y, tx, ty) / 10);
  battle.projectiles.push({ x, y, tx, ty, kind, t: 0, dur, onHit });
}

function updateFx(dt) {
  for (const p of battle.projectiles) {
    p.t += dt;
    if (p.t >= p.dur && !p.done) { p.done = true; if (!battle.ended) p.onHit(); }
  }
  battle.projectiles = battle.projectiles.filter((p) => !p.done);
  battle.effects.forEach((fx) => (fx.t += dt));
  battle.effects = battle.effects.filter((fx) => fx.t < fx.dur);
}

// ---------- Final ----------

function checkEnd() {
  const attackersAlive = battle.units.some((u) => u.team === 'att');
  const reserveLeft = Object.values(battle.reserve).some((v) => v > 0);
  if (destructionPct() >= 100 || battle.timeLeft <= 0 || (battle.deployed > 0 && !attackersAlive && !reserveLeft)) {
    endBattle();
  }
}

/** Termina el ataque: calcula estrellas, botín, XP y trofeos. */
export function endBattle() {
  if (!battle.active || battle.ended) return;
  battle.ended = true;
  const pct = Math.floor(destructionPct());
  const stars = (pct >= 50 ? 1 : 0) + (battle.thDown ? 1 : 0) + (pct >= 100 ? 1 : 0);
  const e = battle.enemy;
  const loot = {};
  for (const r of ['gold', 'food', 'wood']) loot[r] = addRes(r, Math.floor((e.loot[r] * pct) / 100));
  const xp = Math.round(10 + pct / 2 + stars * 20 + e.level * 3);
  const trophies = stars > 0 ? Math.round((e.trophies * stars) / 3) : -Math.min(5, state.player.trophies);
  const gems = stars === 3 ? 2 : 0;
  state.player.trophies += trophies;
  state.res.gems += gems;
  addXp(xp);
  incStat('attacks');
  incStat('destroyed', battle.buildings.filter((b) => countable(b) && !b.alive).length);
  if (stars > 0) {
    incStat('wins');
    state.campaign = Math.max(state.campaign, e.level + 1);
  }
  if (stars === 3) incStat('perfect');
  returnSurvivors();
  rerollEnemies();
  battle.result = { stars, pct, loot, xp, trophies, gems, win: stars > 0 };
  sfx(stars > 0 ? 'victory' : 'defeat');
  emit('battleEnd', battle.result);
}

/** Las tropas sin desplegar y las supervivientes vuelven al ejército. */
function returnSurvivors() {
  // Se restan las tropas que salieron (las entrenadas durante el ataque se conservan)
  for (const [t, n] of Object.entries(battle.armyAtStart)) state.army[t] -= n;
  for (const [t, n] of Object.entries(battle.reserve)) state.army[t] += n;
  for (const u of battle.units) if (u.team === 'att' && u.alive) state.army[u.type]++;
  battle.reserve = {};
  emit('army');
}

/** Sale del modo batalla. */
export function exitBattle() {
  battle.active = false;
  emit('battleExit');
}

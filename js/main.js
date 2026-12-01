// main.js — Arranque con pantalla de carga, bucle del juego, control de la entrada y acciones de los botones.
import { CONFIG, BUILDINGS, CAMPAIGN, LOADING_TIPS } from './data.js';
import { state, session, newGame, loadGame, saveGame, exportSave, importSave, wipeSave, armyCount, hqLevel, parcelIndex } from './state.js';
import { camera, resizeView, centerOn, screenToGrid, gridToScreen, centerTile, defaultZoom, clampCamera, settleCamera } from './render/isometric.js';
import { canPlace, findFreeSpot, lockedParcelAt, unlockParcel, parcelOrigin } from './map.js';
import { drawScene, pickBuilding } from './render/scene.js';
import { getBuildingSprite } from './render/buildingsArt.js';
import { initInput } from './input.js';
import {
  tickEconomy, collect, readyToCollect, getBuilding, placeNew, checkBuild, startUpgrade, speedUp,
  sellBuilding, moveBuilding, trainTroop, speedUpTraining, cancelTraining,
} from './buildings.js';
import { battle } from './combat-ai.js';
import { startBattle, updateBattle, deployAt, endBattle, exitBattle, callAirstrike } from './combat.js';
import { drawPods } from './waves.js';
import { simulateRaids, rerollEnemies, campaignEnemy } from './enemy.js';
import { checkTutorial, skipTutorial, restartTutorial, claimMission } from './missions.js';
import { playDialogue, nextDialogue, chapterStatus } from './campaign.js';
import { generateTerrain } from './world/terrain.js';
import { computeRoads, renderRoads } from './world/paths.js';
import { ambient, initAmbient, refreshAmbient, updateAmbient, drawHelicopter } from './world/ambient.js';
import { updateParticles, burstParticles, spawnParticle } from './fx/particles.js';
import { sfx, unlockAudio, setSoundEnabled } from './audio.js';
import {
  registerActions, initHud, updateHud, toast, flyResource, showBanner, refreshModal, closeModal,
  modalOpen, renderSelPanel, renderPlaceBar, renderTutorial, renderBattleHud, updateBattleHudLive, updateTimers,
} from './ui.js';
import {
  openBuildMenu, openArmyMenu, openAttackMenu, openMissionsMenu, openSettingsMenu, openInfo,
  openBattleResult, openRaidReport, openParcel,
} from './menus.js';
import { on, qs, clamp, updateTweens, fmtTime } from './utils.js';

const canvas = qs('#game');
const ctx = canvas.getContext('2d');
let homeCamera = null, resetting = false, lastDeployError = 0;
let homeTerrain = null, battleTerrain = null, roadLayer = null, roadGrid = null, roadsDirty = true;

// ================= COLOCAR / MOVER =================

function setGhost(x, y) {
  const g = session.ghost, s = BUILDINGS[g.type].size;
  g.x = clamp(x, 0, CONFIG.gridSize - s);
  g.y = clamp(y, 0, CONFIG.gridSize - s);
  g.valid = canPlace(state.buildings, g.type, g.x, g.y, g.moveId ?? null, true) && (session.mode === 'move' || !checkBuild(g.type));
  renderPlaceBar();
}

function ghostTileAt(sx, sy) {
  const g = screenToGrid(sx, sy), s = BUILDINGS[session.ghost.type].size;
  return { x: Math.floor(g.x) - Math.floor((s - 1) / 2), y: Math.floor(g.y) - Math.floor((s - 1) / 2) };
}

function beginPlace(type) {
  const err = checkBuild(type);
  if (err) return toast(err, 'error');
  closeModal(); select(null);
  session.mode = 'place';
  const c = centerTile();
  const spot = findFreeSpot(state.buildings, type, c.x, c.y, true) || c;
  session.ghost = { type, x: spot.x, y: spot.y };
  setGhost(spot.x, spot.y);
}

function beginMove(b) {
  session.mode = 'move';
  session.ghost = { type: b.type, x: b.x, y: b.y, moveId: b.id, level: b.level };
  setGhost(b.x, b.y);
  renderSelPanel();
}

function confirmPlace() {
  const g = session.ghost;
  if (!g) return;
  const s = BUILDINGS[g.type].size;
  if (session.mode === 'move') {
    const err = moveBuilding(getBuilding(g.moveId), g.x, g.y);
    if (err) return toast(err, 'error');
    sfx('build'); burstParticles('dust', g.x + s / 2, g.y + s / 2, 10, { spread: s });
    return cancelPlace();
  }
  const err = placeNew(g.type, g.x, g.y);
  if (err) return toast(err, 'error');
  sfx('build'); burstParticles('dust', g.x + s / 2, g.y + s / 2, 12, { spread: s });
  if (BUILDINGS[g.type].repeat && !checkBuild(g.type)) {
    const next = findFreeSpot(state.buildings, g.type, g.x + 1, g.y, true);
    if (next) return setGhost(next.x, next.y);
  }
  cancelPlace();
}

function cancelPlace() {
  session.mode = 'home'; session.ghost = null;
  renderPlaceBar(); renderSelPanel();
}

function select(id) {
  session.selectedId = id;
  renderSelPanel();
}

// ================= ENTRADA =================

function onTap(sx, sy) {
  if (battle.active) {
    const g = screenToGrid(sx, sy);
    if (session.airstrikeArmed) {
      const err = callAirstrike(g.x, g.y);
      session.airstrikeArmed = false;
      if (err) toast(err, 'error');
      return renderBattleHud();
    }
    const err = deployAt(g.x, g.y);
    if (err && performance.now() - lastDeployError > 1200) { toast(err, 'error'); lastDeployError = performance.now(); }
    return;
  }
  if (session.ghost) {
    const t = ghostTileAt(sx, sy), g = session.ghost;
    if (t.x === g.x && t.y === g.y && g.valid) confirmPlace(); else setGhost(t.x, t.y);
    return;
  }
  const b = pickBuilding(state.buildings, sx, sy);
  if (b && readyToCollect(b) && collect(b) > 0) return;
  if (b) return select(b.id);
  const g = screenToGrid(sx, sy), p = lockedParcelAt(g.x, g.y);
  if (p >= 0) { select(null); return openParcel(p); }
  select(null);
}

function onDragStart(sx, sy) {
  if (battle.active) return false;
  if (session.ghost) {
    const t = ghostTileAt(sx, sy), g = session.ghost, s = BUILDINGS[g.type].size;
    return Math.abs(t.x - g.x) <= s && Math.abs(t.y - g.y) <= s;
  }
  const b = pickBuilding(state.buildings, sx, sy);
  if (b && b.id === session.selectedId) { beginMove(b); return true; }
  return false;
}

function onDrag(sx, sy) {
  if (!session.ghost) return;
  const t = ghostTileAt(sx, sy);
  if (t.x !== session.ghost.x || t.y !== session.ghost.y) setGhost(t.x, t.y);
}

// ================= ATAQUE =================

function beginBattle(enemy) {
  if (!armyCount()) return toast('Entrena tropas antes de atacar', 'error');
  closeModal(); select(null);
  homeCamera = { ...camera };
  battleTerrain = generateTerrain(enemy.seed, 'enemy');
  startBattle(enemy);
  camera.zoom = defaultZoom();
  centerOn(14.5, 15.5);
  renderBattleHud(); renderTutorial();
  toast('Elige tropa abajo y toca fuera de la zona roja para desplegar', 'good', 'attack');
}

function beginChapter(i) {
  if (!armyCount()) return toast('Entrena tropas antes de atacar', 'error');
  closeModal();
  playDialogue(CAMPAIGN[i].intro, () => beginBattle(campaignEnemy(i)));
}

function leaveBattle() {
  closeModal();
  exitBattle();
  battleTerrain = null;
  session.airstrikeArmed = false;
  if (homeCamera) Object.assign(camera, homeCamera);
  renderBattleHud(); renderTutorial();
  saveGame();
}

// ================= AJUSTES =================

function downloadSave() {
  const blob = new Blob([exportSave()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fortaleza-viva-partida-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Partida exportada', 'good', 'save');
}

function pickImport() {
  const input = qs('#importFile');
  input.value = '';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try { importSave(await file.text()); resetting = true; location.reload(); } catch (e) { toast(e.message || 'Archivo no válido', 'error'); }
  };
  input.click();
}

function resetGame() {
  if (!confirm('¿Seguro que quieres reiniciar? Se perderá TODO tu progreso.')) return;
  if (!confirm('Última confirmación: ¿borrar la partida y empezar de cero?')) return;
  resetting = true; wipeSave(); location.reload();
}

// ================= ACCIONES =================
const current = () => getBuilding(session.selectedId);
const report = (err) => err && toast(err, 'error');

registerActions({
  closeModal: () => (battle.active && battle.ended ? leaveBattle() : closeModal()),
  openBuild: openBuildMenu, openArmy: openArmyMenu, openAttack: openAttackMenu, openMissions: openMissionsMenu, openSettings: openSettingsMenu,
  pickBuild: (d) => beginPlace(d.type),
  confirmPlace, cancelPlace,
  deselect: () => select(null),
  upgrade: () => { const err = startUpgrade(current()); if (!err) sfx('build'); report(err); renderSelPanel(); },
  speedUp: () => { report(speedUp(current())); renderSelPanel(); },
  move: () => beginMove(current()),
  info: () => openInfo(current()),
  sell: () => { const b = current(); if (b && confirm(`¿Vender ${BUILDINGS[b.type].name}? Recuperas el 50 % del coste.`)) { report(sellBuilding(b)); sfx('coin'); renderSelPanel(); } },
  train: (d) => { const err = trainTroop(d.type); if (!err) sfx('train'); report(err); refreshModal(); },
  cancelTrain: (d) => { cancelTraining(+d.i); refreshModal(); },
  speedTrain: () => { report(speedUpTraining()); refreshModal(); },
  attackTab: (d) => { session.attackTab = d.tab; refreshModal(); },
  attack: (d) => beginBattle(session.enemyChoices[+d.i]),
  attackChapter: () => beginChapter(state.campaignDone),
  chapter: (d) => { if (chapterStatus(+d.i) === 'open') beginChapter(+d.i); else toast(`Capítulo ${+d.i + 1}: ${CAMPAIGN[+d.i].name} (completado)`, 'info'); },
  reroll: () => { rerollEnemies(); refreshModal(); },
  claim: (d) => { if (claimMission(d.id)) { sfx('coin'); toast('¡Recompensa cobrada!', 'good', 'credits'); refreshModal(); } },
  unlockParcel: (d) => { const err = unlockParcel(+d.i); report(err); if (!err) closeModal(); },
  toggleSound: () => { state.settings.sound = !state.settings.sound; setSoundEnabled(state.settings.sound); refreshModal(); },
  exportSave: downloadSave, importSave: pickImport, resetGame,
  restartTutorial: () => { restartTutorial(); closeModal(); },
  skipTutorial,
  dialogNext: nextDialogue,
  selectTroop: (d) => { battle.selected = d.type; session.airstrikeArmed = false; renderBattleHud(); },
  armAirstrike: () => { session.airstrikeArmed = !session.airstrikeArmed; if (session.airstrikeArmed) toast('Toca el mapa para marcar el bombardeo', 'info', 'airstrike'); renderBattleHud(); },
  endBattle: () => { if (confirm('¿Ordenar la retirada?')) endBattle(); },
  leaveBattle,
});

// ================= EVENTOS =================

on('collected', ({ b, res, amount }) => {
  const s = BUILDINGS[b.type].size, p = gridToScreen(b.x + s / 2, b.y + s / 2);
  flyResource(res, amount, p.x, p.y - 40);
  burstParticles('coin', b.x + s / 2, b.y + s / 2, 8, { z: 30, up: 120 });
  sfx('coin');
});
on('buildComplete', (b) => {
  const d = BUILDINGS[b.type], s = d.size;
  burstParticles('spark', b.x + s / 2, b.y + s / 2, 14, { z: 20, up: 120, spread: s });
  burstParticles('dust', b.x + s / 2, b.y + s / 2, 10, { spread: s });
  if (!d.decor && b.type !== 'barrier') { sfx('complete'); toast(`${d.name} nivel ${b.level} terminado`, 'good', 'check'); }
  renderSelPanel();
  if (modalOpen()) refreshModal();
});
on('buildings', () => { roadsDirty = true; refreshAmbient(state.buildings); });
on('parcelUnlocked', (i) => {
  const o = parcelOrigin(i);
  for (let k = 0; k < 6; k++) burstParticles('dust', o.x + Math.random() * 10, o.y + Math.random() * 10, 8, { spread: 2, up: 60 });
  sfx('collapse'); toast('Zona despejada', 'good', 'build');
});
on('levelup', (lvl) => { sfx('levelup'); showBanner(`<span>ASCENSO</span>Nivel ${lvl}<small>+3 créditos · nuevos edificios disponibles</small>`); });
on('toast', (msg) => toast(msg));
on('tutorial', renderTutorial);
on('trained', () => { if (modalOpen()) refreshModal(); });
on('battleHud', renderBattleHud);
on('waveIncoming', (w) => showBanner(w.boss ? '<span>ALERTA</span>¡Llega el Titán!' : `<span>ALERTA</span>Oleada ${w.index}`));
on('bossDown', () => showBanner('<span>VICTORIA</span>¡Titán derribado!'));
on('battleEnd', (r) => setTimeout(() => {
  const show = () => openBattleResult(r, battle.enemy.name);
  if (r.chapterDone) playDialogue(CAMPAIGN[r.chapter].outro, show); else show();
}, 1100));

// ================= BUCLE =================
let lastFrame = performance.now(), lastEco = Date.now(), uiTimer = 0, fpsAcc = 0, fpsFrames = 0, workMs = 0;
const showFps = /fps/.test(location.search);

function draw(dt) {
  if (battle.active) {
    drawScene(ctx, {
      terrain: battleTerrain, buildings: battle.buildings, units: battle.units, faction: 'enemy', battle: true, dt,
      noDeploy: battle.ended ? null : battle.noDeploy, projectiles: battle.projectiles, beams: battle.beams,
      extraSky: (c) => { drawPods(c); if (battle.strike) drawHelicopter(c, { x: battle.strike.hx, y: battle.strike.y, vx: 1 }, 90); },
    });
    return;
  }
  if (roadsDirty) { roadGrid = computeRoads(state.buildings); roadLayer = renderRoads(roadGrid, hqLevel() >= 3); roadsDirty = false; }
  const hideId = session.ghost?.moveId;
  drawScene(ctx, {
    terrain: homeTerrain, roads: roadLayer, dt,
    buildings: hideId ? state.buildings.filter((b) => b.id !== hideId) : state.buildings,
    units: ambient.soldiers, ghost: session.ghost, selectedId: session.selectedId,
  });
}

function frame(t) {
  const t0 = performance.now();
  const dt = Math.min(100, t - lastFrame) / 1000;
  lastFrame = t;
  const now = Date.now();
  tickEconomy(Math.min(now - lastEco, CONFIG.offlineMaxHours * 3600000));
  lastEco = now;
  updateTweens(dt * 1000);
  settleCamera(dt);
  let fxDt = dt;
  if (battle.active) fxDt = updateBattle(dt);
  else updateAmbient(dt, roadGrid, (x, y) => state.parcels[parcelIndex(x, y)]);
  updateParticles(fxDt);
  draw(fxDt);
  uiTimer += dt;
  if (uiTimer > 0.25) { uiTimer = 0; updateHud(); updateTimers(); updateBattleHudLive(); checkTutorial(); }
  if (showFps) {
    workMs += performance.now() - t0; fpsAcc += dt; fpsFrames++;
    if (fpsAcc > 0.5) {
      const ms = workMs / fpsFrames;
      qs('#fps').textContent = `${Math.round(fpsFrames / fpsAcc)} FPS · ${ms.toFixed(1)} ms/frame (≈${Math.min(999, Math.round(1000 / ms))} FPS posibles)`;
      window.fvPerf = { fps: fpsFrames / fpsAcc, ms };
      fpsAcc = 0; fpsFrames = 0; workMs = 0;
    }
  }
  requestAnimationFrame(frame);
}

function safeSave() { if (!resetting) saveGame(); }

// ================= ARRANQUE (con pantalla de carga) =================

/** Espera al siguiente frame (con respaldo por si la pestaña está en segundo plano y rAF no se dispara). */
const nextFrame = () => new Promise((r) => { requestAnimationFrame(() => r()); setTimeout(r, 80); });

async function loadingStep(pct, text) {
  qs('#loadBar').style.width = pct + '%';
  if (text) qs('#loadText').textContent = text;
  await nextFrame();
}

async function boot() {
  qs('#loadTip').textContent = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
  await loadingStep(5, 'Leyendo órdenes del Alto Mando…');
  const elapsed = loadGame();
  if (elapsed === null) newGame();
  else tickEconomy(Math.min(elapsed, CONFIG.offlineMaxHours * 3600000));
  setSoundEnabled(state.settings.sound);
  await loadingStep(20, 'Cartografiando el valle…');
  homeTerrain = generateTerrain(state.mapSeed, 'ally');
  await loadingStep(55, 'Levantando edificios…');
  const kinds = new Set(state.buildings.map((b) => `${b.type}|${Math.max(1, b.level)}`));
  for (const k of kinds) { const [type, lvl] = k.split('|'); getBuildingSprite(type, +lvl); }
  await loadingStep(80, 'Despertando a la tropa…');
  resizeView(canvas);
  camera.zoom = defaultZoom();
  centerOn(15.5, 15.5);
  initHud(); updateHud(); renderTutorial();
  initAmbient(5); refreshAmbient(state.buildings);
  initInput(canvas, { onTap, onDragStart, onDrag, onFirstInput: unlockAudio });
  window.addEventListener('resize', () => { resizeView(canvas); clampCamera(); });
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  setInterval(safeSave, CONFIG.saveIntervalMs);
  window.addEventListener('beforeunload', safeSave);
  window.addEventListener('pagehide', safeSave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) safeSave(); });
  qs('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !battle.active) closeModal(); });
  if (showFps) qs('#fps').classList.remove('hidden');
  await loadingStep(100, '¡Listo, Comandante!');
  qs('#loading').classList.add('done');
  setTimeout(() => qs('#loading')?.remove(), 600);
  if (elapsed !== null) {
    const raids = simulateRaids(elapsed);
    if (raids.length) openRaidReport(raids);
    else if (elapsed > 60000) toast(`¡Bienvenido de vuelta! La base produjo durante ${fmtTime(Math.min(elapsed / 1000, CONFIG.offlineMaxHours * 3600))}`, 'good');
  }
  saveGame();
  requestAnimationFrame(frame);
}

/** Prueba de rendimiento (solo con ?fps): ataque con ~150 edificios y 40 unidades. */
if (showFps) {
  window.fvStress = async () => {
    const { generateEnemy } = await import('./enemy.js');
    const { spawnUnit } = await import('./combat-ai.js');
    const e = generateEnemy(14, 999);
    const ex = [...e.buildings];
    for (let x = 0; x < CONFIG.gridSize && e.buildings.length < 150; x += 1) for (let y = 0; y < CONFIG.gridSize && e.buildings.length < 150; y += 2) {
      if (canPlace(e.buildings, 'barrier', x, y)) e.buildings.push({ id: 500 + x * 40 + y, type: 'barrier', x, y, level: 2, hp: 600, maxHp: 600, alive: true });
    }
    state.army = { soldier: 30, sniper: 10, tank: 4, drone: 4 };
    beginBattle(e);
    for (let i = 0; i < 20; i++) spawnUnit(['soldier', 'sniper', 'tank', 'drone'][i % 4], 'att', 1 + (i % 10) * 0.5, 1 + Math.floor(i / 10));
    for (let i = 0; i < 20; i++) spawnUnit(['brutus', 'chispa', 'lanzarrocas', 'zangano', 'elite'][i % 5], 'def', 20 + (i % 5) * 0.6, 20 + Math.floor(i / 5) * 0.6, 3);
    camera.zoom = 0.55; centerOn(15, 15);
    return { buildings: e.buildings.length, units: battle.units.length, base: ex.length };
  };
}

boot();

void spawnParticle; void openAttackMenu;

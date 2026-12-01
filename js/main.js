// main.js — Arranque, bucle del juego, control de la entrada y acciones de los botones.
import { CONFIG, BUILDINGS } from './data.js';
import { state, session, newGame, loadGame, saveGame, exportSave, importSave, wipeSave, armyCount } from './state.js';
import {
  camera, resizeView, centerOn, screenToGrid, gridToScreen, canPlace, findFreeSpot, centerTile,
  defaultZoom, clampCamera,
} from './map.js';
import { drawWorld, pickBuilding, popBuilding } from './render.js';
import { initInput } from './input.js';
import {
  tickEconomy, collect, readyToCollect, getBuilding, placeNew, checkBuild, startUpgrade, speedUp,
  sellBuilding, moveBuilding, trainTroop, speedUpTraining, cancelTraining,
} from './buildings.js';
import { battle, startBattle, updateBattle, deployAt, endBattle, exitBattle } from './combat.js';
import { simulateRaids, rerollEnemies } from './enemy.js';
import { checkTutorial, skipTutorial, restartTutorial, claimMission } from './missions.js';
import { sfx, unlockAudio, setSoundEnabled } from './audio.js';
import {
  registerActions, initHud, updateHud, toast, flyResource, showBanner, openModal, refreshModal, closeModal,
  modalOpen, renderSelPanel, renderPlaceBar, renderTutorial, renderBattleHud, updateBattleHudLive, updateTimers,
} from './ui.js';
import {
  openBuildMenu, openArmyMenu, openAttackMenu, openMissionsMenu, openSettingsMenu, openInfo,
  openBattleResult, openRaidReport,
} from './menus.js';
import { on, qs, clamp, updateTweens, fmtTime } from './utils.js';

const canvas = qs('#game');
const ctx = canvas.getContext('2d');
let homeCamera = null;   // cámara de la base guardada durante un ataque
let resetting = false;   // evita guardar mientras se reinicia la partida
let lastDeployError = 0;

// ================= COLOCAR / MOVER EDIFICIOS =================

/** Mueve el fantasma a (x, y) y comprueba si la posición es válida. */
function setGhost(x, y) {
  const g = session.ghost;
  const s = BUILDINGS[g.type].size;
  g.x = clamp(x, 0, CONFIG.gridSize - s);
  g.y = clamp(y, 0, CONFIG.gridSize - s);
  g.valid = canPlace(state.buildings, g.type, g.x, g.y, g.moveId ?? null)
    && (session.mode === 'move' || !checkBuild(g.type));
  renderPlaceBar();
}

/** Casilla origen para un edificio centrado en el punto de pantalla (sx, sy). */
function ghostTileAt(sx, sy) {
  const g = screenToGrid(sx, sy);
  const s = BUILDINGS[session.ghost.type].size;
  return { x: Math.floor(g.x) - Math.floor((s - 1) / 2), y: Math.floor(g.y) - Math.floor((s - 1) / 2) };
}

function beginPlace(type) {
  const err = checkBuild(type);
  if (err) return toast(err, 'error');
  closeModal();
  select(null);
  session.mode = 'place';
  const c = centerTile();
  const spot = findFreeSpot(state.buildings, type, c.x, c.y) || c;
  session.ghost = { type, x: spot.x, y: spot.y };
  setGhost(spot.x, spot.y);
}

function beginMove(b) {
  session.mode = 'move';
  session.ghost = { type: b.type, x: b.x, y: b.y, moveId: b.id };
  setGhost(b.x, b.y);
  renderSelPanel();
}

function confirmPlace() {
  const g = session.ghost;
  if (!g) return;
  if (session.mode === 'move') {
    const err = moveBuilding(getBuilding(g.moveId), g.x, g.y);
    if (err) return toast(err, 'error');
    sfx('build');
    popBuilding(g.moveId);
    return cancelPlace();
  }
  const err = placeNew(g.type, g.x, g.y);
  if (err) return toast(err, 'error');
  sfx('build');
  popBuilding(state.buildings[state.buildings.length - 1].id);
  // Murallas y decoración: se sigue colocando en una casilla contigua
  if (BUILDINGS[g.type].repeat && !checkBuild(g.type)) {
    const next = findFreeSpot(state.buildings, g.type, g.x + 1, g.y);
    if (next) return setGhost(next.x, next.y);
  }
  cancelPlace();
}

function cancelPlace() {
  session.mode = 'home';
  session.ghost = null;
  renderPlaceBar();
  renderSelPanel();
}

function select(id) {
  session.selectedId = id;
  renderSelPanel();
}

// ================= ENTRADA (toques y arrastres) =================

function onTap(sx, sy) {
  if (battle.active) {
    const g = screenToGrid(sx, sy);
    const err = deployAt(g.x, g.y);
    if (err && performance.now() - lastDeployError > 1200) {
      toast(err, 'error');
      lastDeployError = performance.now();
    }
    return;
  }
  if (session.ghost) {
    const t = ghostTileAt(sx, sy);
    const g = session.ghost;
    if (t.x === g.x && t.y === g.y && g.valid) confirmPlace(); // tocar dos veces = confirmar
    else setGhost(t.x, t.y);
    return;
  }
  const b = pickBuilding(state.buildings, sx, sy);
  if (b && readyToCollect(b) && collect(b) > 0) return;
  select(b ? b.id : null);
}

function onDragStart(sx, sy) {
  if (battle.active) return false;
  if (session.ghost) {
    const t = ghostTileAt(sx, sy), g = session.ghost, s = BUILDINGS[g.type].size;
    return Math.abs(t.x - g.x) <= s && Math.abs(t.y - g.y) <= s; // arrastrar el fantasma
  }
  const b = pickBuilding(state.buildings, sx, sy);
  if (b && b.id === session.selectedId) { beginMove(b); return true; } // arrastrar el seleccionado lo mueve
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
  closeModal();
  select(null);
  homeCamera = { ...camera };
  startBattle(enemy);
  camera.zoom = defaultZoom();
  centerOn(14.5, 14.5);
  renderBattleHud();
  renderTutorial();
  toast('Elige tropa abajo y toca fuera de la zona roja para desplegar', 'good');
}

function leaveBattle() {
  closeModal();
  exitBattle();
  if (homeCamera) Object.assign(camera, homeCamera);
  renderBattleHud();
  renderTutorial();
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
  toast('Partida exportada', 'good');
}

function pickImport() {
  const input = qs('#importFile');
  input.value = '';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      importSave(await file.text());
      resetting = true;
      location.reload();
    } catch (e) {
      toast(e.message || 'Archivo no válido', 'error');
    }
  };
  input.click();
}

function resetGame() {
  if (!confirm('¿Seguro que quieres reiniciar? Se perderá TODO tu progreso.')) return;
  if (!confirm('Última confirmación: ¿borrar la partida y empezar de cero?')) return;
  resetting = true;
  wipeSave();
  location.reload();
}

// ================= ACCIONES DE BOTONES =================
const current = () => getBuilding(session.selectedId);
const report = (err, okMsg) => (err ? toast(err, 'error') : okMsg && toast(okMsg, 'good'));

registerActions({
  closeModal: () => (battle.active && battle.ended ? leaveBattle() : closeModal()),
  openBuild: openBuildMenu, openArmy: openArmyMenu, openAttack: openAttackMenu,
  openMissions: openMissionsMenu, openSettings: openSettingsMenu,
  pickBuild: (d) => beginPlace(d.type),
  confirmPlace, cancelPlace,
  deselect: () => select(null),
  upgrade: () => { const err = startUpgrade(current()); if (!err) sfx('build'); report(err); renderSelPanel(); },
  speedUp: () => { report(speedUp(current())); renderSelPanel(); },
  move: () => beginMove(current()),
  info: () => openInfo(current()),
  sell: () => {
    const b = current();
    if (b && confirm(`¿Vender ${BUILDINGS[b.type].name}? Recuperas el 50 % del coste.`)) { report(sellBuilding(b)); sfx('coin'); renderSelPanel(); }
  },
  train: (d) => { const err = trainTroop(d.type); if (!err) sfx('train'); report(err); refreshModal(); },
  cancelTrain: (d) => { cancelTraining(+d.i); refreshModal(); },
  speedTrain: () => { report(speedUpTraining()); refreshModal(); },
  attackTab: (d) => { session.attackTab = d.tab; refreshModal(); },
  attack: (d) => beginBattle(session.enemyChoices[+d.i]),
  reroll: () => { rerollEnemies(); refreshModal(); },
  claim: (d) => { if (claimMission(d.id)) { sfx('coin'); toast('¡Recompensa cobrada!', 'good'); refreshModal(); } },
  toggleSound: () => { state.settings.sound = !state.settings.sound; setSoundEnabled(state.settings.sound); refreshModal(); },
  exportSave: downloadSave, importSave: pickImport, resetGame,
  restartTutorial: () => { restartTutorial(); closeModal(); },
  skipTutorial,
  selectTroop: (d) => { battle.selected = d.type; renderBattleHud(); },
  endBattle: () => { if (confirm('¿Terminar el ataque ahora?')) endBattle(); },
  leaveBattle,
});

// ================= EVENTOS DEL JUEGO =================

on('collected', ({ b, res, amount }) => {
  const s = BUILDINGS[b.type].size;
  const p = gridToScreen(b.x + s / 2, b.y + s / 2);
  flyResource(res, amount, p.x, p.y - 40);
  sfx('coin');
});
on('buildComplete', (b) => {
  popBuilding(b.id);
  const d = BUILDINGS[b.type];
  if (!d.decor && b.type !== 'wall') { sfx('complete'); toast(`✅ ${d.name} nivel ${b.level} terminado`, 'good'); }
  renderSelPanel();
  if (modalOpen()) refreshModal();
});
on('levelup', (lvl) => { sfx('levelup'); showBanner(`⭐ ¡Nivel ${lvl}! ⭐<small>+3 💎 · nuevos edificios disponibles</small>`); });
on('toast', (msg) => toast(msg));
on('tutorial', renderTutorial);
on('trained', () => { if (modalOpen()) refreshModal(); });
on('battleHud', renderBattleHud);
on('battleEnd', (r) => setTimeout(() => openBattleResult(r, battle.enemy.name), 900));

// ================= BUCLE PRINCIPAL =================
let lastFrame = performance.now();
let lastEco = Date.now();
let uiTimer = 0;

function draw() {
  if (battle.active) {
    drawWorld(ctx, {
      buildings: battle.buildings, units: battle.units, projectiles: battle.projectiles,
      effects: battle.effects, battle: true, noDeploy: battle.ended ? null : battle.noDeploy,
    });
  } else {
    const hideId = session.ghost?.moveId;
    drawWorld(ctx, {
      buildings: hideId ? state.buildings.filter((b) => b.id !== hideId) : state.buildings,
      ghost: session.ghost, selectedId: session.selectedId,
    });
  }
}

function frame(t) {
  const dt = Math.min(100, t - lastFrame);
  lastFrame = t;
  const now = Date.now();
  tickEconomy(Math.min(now - lastEco, CONFIG.offlineMaxHours * 3600000));
  lastEco = now;
  updateTweens(dt);
  if (battle.active) updateBattle(dt / 1000);
  draw();
  uiTimer += dt;
  if (uiTimer > 250) {
    uiTimer = 0;
    updateHud();
    updateTimers();
    updateBattleHudLive();
    checkTutorial();
  }
  requestAnimationFrame(frame);
}

function safeSave() {
  if (!resetting) saveGame();
}

// ================= ARRANQUE =================

function boot() {
  const elapsed = loadGame();
  if (elapsed === null) newGame();
  else tickEconomy(Math.min(elapsed, CONFIG.offlineMaxHours * 3600000)); // producción offline (máx. 8 h)
  setSoundEnabled(state.settings.sound);
  resizeView(canvas);
  camera.zoom = defaultZoom();
  centerOn(15.5, 15.5);
  initHud();
  updateHud();
  renderTutorial();
  initInput(canvas, { onTap, onDragStart, onDrag, onFirstInput: unlockAudio });
  window.addEventListener('resize', () => { resizeView(canvas); clampCamera(); });
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  setInterval(safeSave, CONFIG.saveIntervalMs);
  window.addEventListener('beforeunload', safeSave);
  window.addEventListener('pagehide', safeSave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) safeSave(); });
  qs('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !battle.active) closeModal(); });
  if (elapsed !== null) {
    const raids = simulateRaids(elapsed);
    if (raids.length) openRaidReport(raids);
    else if (elapsed > 60000) toast(`¡Bienvenido de vuelta! Tu pueblo produjo durante ${fmtTime(Math.min(elapsed / 1000, CONFIG.offlineMaxHours * 3600))}`, 'good');
  }
  saveGame();
  qs('#loading')?.remove();
  requestAnimationFrame(frame);
}

boot();

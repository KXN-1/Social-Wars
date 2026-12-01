// buildings.js — Construcción, mejoras, venta, producción, recolección y entrenamiento de tropas.
import {
  CONFIG, BUILDINGS, TROOPS, scaledCost, productionPerHour, buildTimeMs, creditsForMs, maxCountFor,
} from './data.js';
import {
  state, session, pay, canAfford, addRes, addXp, incStat, hqLevel, countType, completedOf, bestLevelOf,
  armyHousing, armyCapacity, productionBonus,
} from './state.js';
import { canPlace } from './map.js';
import { emit } from './utils.js';

/** Obras en curso que ocupan constructor. */
export const buildersBusy = () =>
  state.buildings.filter((b) => b.build && !BUILDINGS[b.type].noBuilder).length;

/** Busca un edificio por id. */
export const getBuilding = (id) => state.buildings.find((b) => b.id === id) || null;

// ================= CONSTRUIR =================

/** Devuelve un mensaje de error si no se puede construir "type", o null si se puede. */
export function checkBuild(type) {
  const d = BUILDINGS[type];
  if (state.player.level < d.reqLevel) return `Requiere nivel de jugador ${d.reqLevel}`;
  if (countType(type) >= maxCountFor(type, hqLevel())) return maxCountFor(type, hqLevel()) === 0 ? 'Requiere un Cuartel General de más nivel' : 'Máximo alcanzado: mejora el Cuartel General';
  if (!d.noBuilder && buildersBusy() >= CONFIG.builders) return 'Todos los ingenieros están ocupados';
  if (!canAfford(scaledCost(type, 1))) return 'Recursos insuficientes';
  return null;
}

/** Coloca un edificio nuevo en (x, y). Devuelve error o null. */
export function placeNew(type, x, y) {
  const err = checkBuild(type);
  if (err) return err;
  if (!canPlace(state.buildings, type, x, y, null, true)) return 'No hay espacio ahí (o la parcela está bloqueada)';
  pay(scaledCost(type, 1));
  const now = Date.now();
  const b = {
    id: state.nextId++, type, x, y, level: 0, stored: 0,
    build: { start: now, end: now + buildTimeMs(type, 1), toLevel: 1 },
  };
  state.buildings.push(b);
  emit('buildings');
  return null;
}

// ================= MEJORAR =================

/** Error que impide mejorar b, o null. */
export function checkUpgrade(b) {
  const d = BUILDINGS[b.type];
  if (d.decor) return 'Las decoraciones no se mejoran';
  if (b.build) return 'Ya está en obras';
  if (b.level >= CONFIG.maxBuildingLevel) return 'Nivel máximo alcanzado';
  if (b.type === 'hq') {
    const need = d.reqPlayerLevelByHQ[b.level];
    if (state.player.level < need) return `Requiere nivel de jugador ${need}`;
  } else if (b.level >= hqLevel()) {
    return 'Mejora antes el Cuartel General';
  }
  if (!d.noBuilder && buildersBusy() >= CONFIG.builders) return 'Todos los ingenieros están ocupados';
  if (!canAfford(scaledCost(b.type, b.level + 1))) return 'Recursos insuficientes';
  return null;
}

/** Empieza la mejora de b. Devuelve error o null. */
export function startUpgrade(b) {
  const err = checkUpgrade(b);
  if (err) return err;
  pay(scaledCost(b.type, b.level + 1));
  const now = Date.now();
  b.build = { start: now, end: now + buildTimeMs(b.type, b.level + 1), toLevel: b.level + 1 };
  emit('buildings');
  return null;
}

/** Termina una obra (construcción o mejora). */
export function completeBuild(b) {
  const isNew = b.level === 0;
  const d = BUILDINGS[b.type];
  b.level = b.build.toLevel;
  b.build = null;
  addXp(d.xp * b.level);
  if (isNew) {
    incStat('built');
    if (d.decor) incStat('decor');
  } else {
    incStat('upgrades');
  }
  emit('buildComplete', b);
  emit('buildings');
}

/** Gemas para terminar ya la obra de b. */
export const speedUpCost = (b) => (b.build ? creditsForMs(b.build.end - Date.now()) : 0);

/** Termina la obra pagando gemas. */
export function speedUp(b) {
  const cost = speedUpCost(b);
  if (!b.build) return 'No hay obra que acelerar';
  if (state.res.credits < cost) return 'Créditos insuficientes';
  state.res.credits -= cost;
  completeBuild(b);
  emit('res');
  return null;
}

// ================= VENDER / MOVER =================

/** Recursos que se devuelven al vender b. */
export function sellValue(b) {
  const lvl = Math.max(1, b.build ? b.build.toLevel : b.level);
  const out = {};
  for (const [r, v] of Object.entries(scaledCost(b.type, lvl))) out[r] = Math.floor(v * CONFIG.sellRefund);
  return out;
}

/** Vende (elimina) un edificio. */
export function sellBuilding(b) {
  if (b.type === 'hq') return 'No puedes vender el Cuartel General';
  for (const [r, v] of Object.entries(sellValue(b))) addRes(r, v);
  state.buildings = state.buildings.filter((x) => x.id !== b.id);
  if (session.selectedId === b.id) session.selectedId = null;
  emit('buildings');
  return null;
}

/** Mueve un edificio a (x, y). */
export function moveBuilding(b, x, y) {
  if (!canPlace(state.buildings, b.type, x, y, b.id, true)) return 'No hay espacio ahí (o la parcela está bloqueada)';
  b.x = x;
  b.y = y;
  emit('buildings');
  return null;
}

// ================= PRODUCCIÓN =================

/** Máximo que puede acumular un productor. */
/** Producción por hora real de un edificio (con el bono de los generadores). */
export const effectiveRate = (b) => productionPerHour(b.type, b.level) * (1 + productionBonus());

export const bufferMax = (b) => effectiveRate(b) * CONFIG.bufferHours;

/** ¿Tiene b recursos suficientes para mostrar la burbuja de recoger? */
export function readyToCollect(b) {
  const d = BUILDINGS[b.type];
  if (!d.produces || b.level < 1) return false;
  return b.stored >= Math.max(1, bufferMax(b) * CONFIG.readyFraction);
}

/** Recoge lo producido por b. Devuelve la cantidad recogida. */
export function collect(b) {
  const d = BUILDINGS[b.type];
  if (!d.produces || b.stored < 1) return 0;
  const got = addRes(d.produces, Math.floor(b.stored));
  if (got <= 0) {
    emit('toast', '¡Silos llenos! Construye o mejora un Silo blindado.');
    return 0;
  }
  b.stored -= got;
  incStat('collects');
  incStat('collected_' + d.produces, got);
  addXp(Math.max(1, Math.round(got / 40)));
  emit('collected', { b, res: d.produces, amount: got });
  return got;
}

/** Avanza la economía dtMs milisegundos: obras, producción y entrenamiento. */
export function tickEconomy(dtMs) {
  const now = Date.now();
  for (const b of state.buildings) {
    if (b.build && now >= b.build.end) completeBuild(b);
    const d = BUILDINGS[b.type];
    if (d.produces && b.level > 0) {
      const rate = effectiveRate(b);
      b.stored = Math.min(bufferMax(b), b.stored + (rate * dtMs) / 3600000);
    }
  }
  tickTraining(dtMs);
}

// ================= ENTRENAMIENTO =================

/** Velocidad de entrenamiento: cada cuartel terminado entrena en paralelo. */
export const trainingSpeed = () => completedOf('training').length;

/** Error que impide entrenar "type", o null. */
export function checkTrain(type) {
  const t = TROOPS[type];
  if (!trainingSpeed()) return 'Necesitas un Campo de entrenamiento terminado';
  for (const [bt, lvl] of Object.entries(t.req)) if (bestLevelOf(bt) < lvl) return `Requiere ${BUILDINGS[bt].name} nivel ${lvl}`;
  if (armyHousing() + t.housing > armyCapacity()) return 'Ejército completo';
  if (!canAfford(t.cost)) return 'Recursos insuficientes';
  return null;
}

/** Añade una tropa a la cola. */
export function trainTroop(type) {
  const err = checkTrain(type);
  if (err) return err;
  pay(TROOPS[type].cost);
  state.trainQueue.push({ type, msLeft: TROOPS[type].timeSec * 1000 });
  emit('army');
  return null;
}

/** Procesa la cola de entrenamiento. */
function tickTraining(dtMs) {
  const speed = trainingSpeed();
  if (!speed) return;
  let budget = dtMs * speed;
  while (budget > 0 && state.trainQueue.length) {
    const q = state.trainQueue[0];
    const used = Math.min(budget, q.msLeft);
    q.msLeft -= used;
    budget -= used;
    if (q.msLeft <= 0) {
      state.trainQueue.shift();
      state.army[q.type]++;
      incStat('trained');
      addXp(1);
      emit('trained', q.type);
      emit('army');
    }
  }
}

/** Tiempo total (ms) que falta para vaciar la cola. */
export function queueTimeLeft() {
  const speed = trainingSpeed() || 1;
  return state.trainQueue.reduce((s, q) => s + q.msLeft, 0) / speed;
}

/** Termina toda la cola con gemas. */
export function speedUpTraining() {
  const cost = creditsForMs(queueTimeLeft());
  if (!state.trainQueue.length) return 'La cola está vacía';
  if (state.res.credits < cost) return 'Créditos insuficientes';
  state.res.credits -= cost;
  state.trainQueue.forEach((q) => (q.msLeft = 0));
  tickTraining(1);
  emit('res');
  return null;
}

/** Cancela la tropa en la posición i de la cola y devuelve su coste. */
export function cancelTraining(i) {
  const q = state.trainQueue[i];
  if (!q) return;
  state.trainQueue.splice(i, 1);
  for (const [r, v] of Object.entries(TROOPS[q.type].cost)) addRes(r, v);
  emit('army');
}

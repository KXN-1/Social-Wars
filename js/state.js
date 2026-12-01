// state.js — Estado global de la partida, consultas comunes y guardado/carga en localStorage.
import { CONFIG, BUILDINGS, TROOPS, xpForLevel, buildingCapacity, barracksArmyCap } from './data.js';
import { emit } from './utils.js';

const SAVE_KEY = 'fortalezaViva.save.v1';

/** Estado persistente (se guarda). Se reemplaza su contenido, nunca la referencia. */
export const state = {};

/** Estado de sesión (no se guarda): modo de juego, selección, edificio fantasma... */
export const session = {
  mode: 'home',        // 'home' | 'place' | 'move' | 'battle'
  selectedId: null,
  ghost: null,         // { type, x, y, moveId? } mientras se coloca o mueve
  attackTab: 'rivals', // pestaña activa del menú de ataque
};

/** Partida nueva sin edificios. */
function freshState() {
  const now = Date.now();
  return {
    version: 1,
    createdAt: now,
    lastSave: now,
    player: { level: 1, xp: 0, trophies: 0 },
    res: { ...CONFIG.startResources },
    buildings: [],
    nextId: 1,
    army: { warrior: 0, archer: 0, giant: 0, mage: 0 },
    trainQueue: [],
    stats: {
      built: 0, upgrades: 0, decor: 0, collects: 0, collected_gold: 0, collected_food: 0,
      collected_wood: 0, trained: 0, attacks: 0, wins: 0, perfect: 0, destroyed: 0,
    },
    claimed: {},
    tutorial: { step: 0, done: false },
    campaign: 1,
    enemySeed: Math.floor(Math.random() * 1e9),
    settings: { sound: true },
  };
}

/** Sustituye el contenido de "state" por el de obj. */
function replaceState(obj) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, obj);
}

/** Añade un edificio ya terminado (para la base inicial). */
export function addBuildingRaw(type, x, y, level = 1) {
  const b = { id: state.nextId++, type, x, y, level, stored: 0, build: null };
  state.buildings.push(b);
  return b;
}

/** Crea una partida nueva con la base inicial. */
export function newGame() {
  replaceState(freshState());
  const c = Math.floor(CONFIG.gridSize / 2) - 1;
  addBuildingRaw('townhall', c, c);
  addBuildingRaw('mine', c - 4, c + 2).stored = 150;
  const trees = [[4, 6], [6, 23], [23, 4], [24, 21], [3, 15], [18, 25], [10, 3], [26, 12], [8, 9], [21, 9]];
  trees.forEach(([x, y]) => addBuildingRaw('tree', x, y));
  [[c + 4, c - 1], [c + 4, c + 3], [c - 1, c + 4]].forEach(([x, y]) => addBuildingRaw('flowers', x, y));
}

// ================= GUARDADO =================

/** Guarda la partida en localStorage. */
export function saveGame() {
  if (!state.player) return;
  state.lastSave = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('No se pudo guardar la partida:', e);
  }
}

/** Comprueba que un objeto parece una partida válida. */
function validSave(d) {
  return d && typeof d === 'object' && Array.isArray(d.buildings) && d.res && d.player
    && d.buildings.every((b) => BUILDINGS[b.type] && Number.isFinite(b.x) && Number.isFinite(b.y));
}

/** Completa campos que falten (partidas de versiones antiguas). */
function migrate(d) {
  const base = freshState();
  return {
    ...base, ...d,
    player: { ...base.player, ...d.player },
    res: { ...base.res, ...d.res },
    army: { ...base.army, ...d.army },
    stats: { ...base.stats, ...d.stats },
    settings: { ...base.settings, ...d.settings },
    tutorial: { ...base.tutorial, ...d.tutorial },
    trainQueue: Array.isArray(d.trainQueue) ? d.trainQueue : [],
    claimed: d.claimed || {},
  };
}

/** Carga la partida. Devuelve los ms transcurridos desde el último guardado, o null si no hay. */
export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!validSave(data)) return null;
    replaceState(migrate(data));
    return Math.max(0, Date.now() - (data.lastSave || Date.now()));
  } catch (e) {
    console.warn('Partida guardada dañada, se empieza de cero.', e);
    return null;
  }
}

/** Devuelve la partida como texto JSON. */
export const exportSave = () => JSON.stringify(state, null, 2);

/** Reemplaza la partida por la contenida en un JSON (lanza error si no es válida). */
export function importSave(text) {
  const d = JSON.parse(text);
  if (!validSave(d)) throw new Error('El archivo no es una partida de Fortaleza Viva.');
  replaceState(migrate(d));
  saveGame();
}

/** Borra la partida guardada. */
export const wipeSave = () => localStorage.removeItem(SAVE_KEY);

// ================= CONSULTAS =================

/** Nivel del Ayuntamiento (mínimo 1). */
export function thLevel() {
  const th = state.buildings.find((b) => b.type === 'townhall');
  return th ? Math.max(1, th.level) : 1;
}

/** Número de edificios de un tipo (incluidos los que están en obras). */
export const countType = (type) => state.buildings.filter((b) => b.type === type).length;

/** Edificios de un tipo ya terminados (nivel ≥ 1). */
export const completedOf = (type) => state.buildings.filter((b) => b.type === type && b.level > 0);

/** Capacidad máxima de un recurso (suma del Ayuntamiento y los Almacenes). */
export function capacity(res) {
  if (res === 'gems') return Infinity;
  return state.buildings
    .filter((b) => b.level > 0 && BUILDINGS[b.type].capacity)
    .reduce((sum, b) => sum + buildingCapacity(b.type, b.level), 0);
}

/** ¿Hay recursos suficientes para pagar "cost"? */
export const canAfford = (cost) => Object.entries(cost).every(([r, v]) => (state.res[r] || 0) >= v);

/** Paga un coste. Devuelve false si no alcanza. */
export function pay(cost) {
  if (!canAfford(cost)) return false;
  for (const [r, v] of Object.entries(cost)) state.res[r] -= v;
  emit('res');
  return true;
}

/** Suma recursos respetando la capacidad. Devuelve lo que realmente se añadió. */
export function addRes(r, amount) {
  const before = state.res[r] || 0;
  const after = Math.max(before, Math.min(capacity(r), before + amount));
  state.res[r] = after;
  emit('res');
  return after - before;
}

/** Suma XP y gestiona la subida de nivel (cada nivel da gemas). */
export function addXp(n) {
  const p = state.player;
  p.xp += Math.round(n);
  while (p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    state.res.gems += 3;
    emit('levelup', p.level);
  }
  emit('xp');
}

/** Incrementa una estadística. */
export function incStat(key, n = 1) {
  state.stats[key] = (state.stats[key] || 0) + n;
  emit('stats');
}

/** Valor de una estadística para misiones y tutorial. */
export function statValue(key) {
  if (key.startsWith('count:')) return countType(key.slice(6));
  if (key === 'th') return thLevel();
  if (key === 'level') return state.player.level;
  return state.stats[key] || 0;
}

/** Espacio de ejército ocupado (tropas listas + en cola). */
export function armyHousing() {
  let h = 0;
  for (const [t, n] of Object.entries(state.army)) h += TROOPS[t].housing * n;
  for (const q of state.trainQueue) h += TROOPS[q.type].housing;
  return h;
}

/** Capacidad total de ejército (suma de cuarteles terminados). */
export const armyCapacity = () => completedOf('barracks').reduce((s, b) => s + barracksArmyCap(b.level), 0);

/** Nivel del mejor cuartel (define el nivel de las tropas). */
export const maxBarracksLevel = () => completedOf('barracks').reduce((m, b) => Math.max(m, b.level), 0);

/** Número total de tropas listas. */
export const armyCount = () => Object.values(state.army).reduce((a, b) => a + b, 0);

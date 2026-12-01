// state.js — Estado global, consultas comunes, guardado/carga y MIGRACIÓN de partidas antiguas.
import { CONFIG, BUILDINGS, TROOPS, xpForLevel, buildingCapacity, trainingArmyCap } from './data.js';
import { emit } from './utils.js';

const SAVE_KEY = 'fortalezaViva.save.v1'; // se mantiene la clave para encontrar las partidas antiguas
const SAVE_VERSION = 2;

/** Estado persistente. Se reemplaza su contenido, nunca la referencia. */
export const state = {};

/** Estado de sesión (no se guarda). */
export const session = { mode: 'home', selectedId: null, ghost: null, attackTab: 'campaign', airstrikeArmed: false };

function freshState() {
  const now = Date.now();
  return {
    version: SAVE_VERSION, createdAt: now, lastSave: now,
    player: { level: 1, xp: 0, trophies: 0 },
    res: { ...CONFIG.startResources },
    buildings: [], nextId: 1,
    army: { soldier: 0, sniper: 0, tank: 0, drone: 0 },
    trainQueue: [],
    stats: {
      built: 0, upgrades: 0, decor: 0, collects: 0, collected_money: 0, collected_rations: 0,
      collected_metal: 0, trained: 0, attacks: 0, wins: 0, perfect: 0, destroyed: 0, parcels: 0,
    },
    claimed: {},
    tutorial: { step: 0, done: false },
    campaign: 1,          // dificultad de los rivales procedurales
    campaignDone: 0,      // capítulos de campaña completados
    parcels: Array.from({ length: 9 }, (_, i) => CONFIG.parcelsStart.includes(i)),
    mapSeed: Math.floor(Math.random() * 1e9),
    enemySeed: Math.floor(Math.random() * 1e9),
    settings: { sound: true },
  };
}

function replaceState(obj) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, obj);
}

export function addBuildingRaw(type, x, y, level = 1) {
  const b = { id: state.nextId++, type, x, y, level, stored: 0, build: null };
  state.buildings.push(b);
  return b;
}

/** Partida nueva con la base inicial dentro de las parcelas abiertas. */
export function newGame() {
  replaceState(freshState());
  addBuildingRaw('hq', 13, 13);
  addBuildingRaw('supply', 17, 14).stored = 150;
  [[11, 17], [12, 17], [16, 11]].forEach(([x, y]) => addBuildingRaw('sandbags', x, y));
  addBuildingRaw('flag', 12, 12);
  addBuildingRaw('tent', 21, 16);
  addBuildingRaw('container', 24, 12);
}

// ================= MIGRACIÓN =================

/** Tablas de conversión de la versión 1 (fantasía medieval) a la 2 (militar). */
const V1_TYPES = { townhall: 'hq', farm: 'hydro', mine: 'supply', sawmill: 'foundry', storage: 'depot', barracks: 'training', tower: 'turret', wall: 'barrier', tree: 'sandbags', flowers: 'flag', fountain: 'jeep' };
const V1_RES = { gold: 'money', food: 'rations', wood: 'metal', gems: 'credits' };
const V1_TROOPS = { warrior: 'soldier', archer: 'sniper', giant: 'tank', mage: 'drone' };

const renameKeys = (obj, table) => Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [table[k] || k, v]));

/** Convierte una partida v1 al formato v2. No toca partidas que ya son v2. */
export function migrateV1(d) {
  if ((d.version || 1) >= 2) return d;
  const out = { ...d, version: 2 };
  out.buildings = (d.buildings || []).map((b) => ({ ...b, type: V1_TYPES[b.type] || b.type }));
  out.res = renameKeys(d.res, V1_RES);
  out.army = renameKeys(d.army, V1_TROOPS);
  out.trainQueue = (d.trainQueue || []).map((q) => ({ ...q, type: V1_TROOPS[q.type] || q.type }));
  out.stats = renameKeys(d.stats, { collected_gold: 'collected_money', collected_food: 'collected_rations', collected_wood: 'collected_metal' });
  // Se abren las parcelas que ya tenían edificios para que nada quede bloqueado
  out.parcels = Array.from({ length: 9 }, (_, i) => CONFIG.parcelsStart.includes(i));
  for (const b of out.buildings) {
    const s = BUILDINGS[b.type]?.size || 1;
    for (let x = b.x; x < b.x + s; x++) for (let y = b.y; y < b.y + s; y++) out.parcels[parcelIndex(x, y)] = true;
  }
  out.campaignDone = 0;
  return out;
}

/** Índice de parcela de una casilla. */
export const parcelIndex = (x, y) => Math.floor(y / CONFIG.parcelSize) * 3 + Math.floor(x / CONFIG.parcelSize);

/** Completa campos que falten. */
function fillDefaults(d) {
  const base = freshState();
  return {
    ...base, ...d,
    player: { ...base.player, ...d.player }, res: { ...base.res, ...d.res },
    army: { ...base.army, ...d.army }, stats: { ...base.stats, ...d.stats },
    settings: { ...base.settings, ...d.settings }, tutorial: { ...base.tutorial, ...d.tutorial },
    trainQueue: Array.isArray(d.trainQueue) ? d.trainQueue.filter((q) => TROOPS[q.type]) : [],
    claimed: d.claimed || {},
    parcels: Array.isArray(d.parcels) && d.parcels.length === 9 ? d.parcels : base.parcels,
  };
}

function validShape(d) {
  return d && typeof d === 'object' && Array.isArray(d.buildings) && d.res && d.player;
}

/** Migra y valida; devuelve null si el objeto no es una partida usable. */
function prepare(d) {
  if (!validShape(d)) return null;
  const m = fillDefaults(migrateV1(d));
  m.buildings = m.buildings.filter((b) => BUILDINGS[b.type] && Number.isFinite(b.x) && Number.isFinite(b.y));
  for (const k of Object.keys(m.army)) if (!TROOPS[k]) delete m.army[k];
  return m;
}

// ================= GUARDADO =================

export function saveGame() {
  if (!state.player) return;
  state.lastSave = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { console.warn('No se pudo guardar la partida:', e); }
}

/** Carga la partida. Devuelve los ms desde el último guardado, o null si no hay. */
export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const m = prepare(data);
    if (!m) return null;
    replaceState(m);
    return Math.max(0, Date.now() - (data.lastSave || Date.now()));
  } catch (e) {
    console.warn('Partida guardada dañada, se empieza de cero.', e);
    return null;
  }
}

export const exportSave = () => JSON.stringify(state, null, 2);

export function importSave(text) {
  const m = prepare(JSON.parse(text));
  if (!m) throw new Error('El archivo no es una partida de Fortaleza Viva.');
  replaceState(m);
  saveGame();
}

export const wipeSave = () => localStorage.removeItem(SAVE_KEY);

// ================= CONSULTAS =================

export function hqLevel() {
  const hq = state.buildings.find((b) => b.type === 'hq');
  return hq ? Math.max(1, hq.level) : 1;
}

export const countType = (type) => state.buildings.filter((b) => b.type === type).length;
export const completedOf = (type) => state.buildings.filter((b) => b.type === type && b.level > 0);
/** Nivel más alto de un tipo de edificio terminado (0 si no hay). */
export const bestLevelOf = (type) => completedOf(type).reduce((m, b) => Math.max(m, b.level), 0);

/** Suma de niveles de los edificios de un tipo con un bono (generador, radar...). */
const levelSum = (type) => completedOf(type).reduce((s, b) => s + b.level, 0);
export const productionBonus = () => Math.min(0.5, levelSum('generator') * BUILDINGS.generator.prodBonus);
export const lootBonus = () => levelSum('radar') * BUILDINGS.radar.lootBonus;
export const troopDamageBonus = () => bestLevelOf('lab') * BUILDINGS.lab.dmgBonus;

export function capacity(res) {
  if (res === 'credits') return Infinity;
  return state.buildings
    .filter((b) => b.level > 0 && BUILDINGS[b.type].capacity)
    .reduce((sum, b) => sum + buildingCapacity(b.type, b.level), 0);
}

export const canAfford = (cost) => Object.entries(cost).every(([r, v]) => (state.res[r] || 0) >= v);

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

export function addXp(n) {
  const p = state.player;
  p.xp += Math.round(n);
  while (p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    state.res.credits += 3;
    emit('levelup', p.level);
  }
  emit('xp');
}

export function incStat(key, n = 1) {
  state.stats[key] = (state.stats[key] || 0) + n;
  emit('stats');
}

export function statValue(key) {
  if (key.startsWith('count:')) return countType(key.slice(6));
  if (key === 'hq') return hqLevel();
  if (key === 'level') return state.player.level;
  if (key === 'campaign') return state.campaignDone;
  return state.stats[key] || 0;
}

export function armyHousing() {
  let h = 0;
  for (const [t, n] of Object.entries(state.army)) h += (TROOPS[t]?.housing || 0) * n;
  for (const q of state.trainQueue) h += TROOPS[q.type].housing;
  return h;
}

export const armyCapacity = () => completedOf('training').reduce((s, b) => s + trainingArmyCap(b.level), 0);
export const armyCount = () => Object.values(state.army).reduce((a, b) => a + b, 0);

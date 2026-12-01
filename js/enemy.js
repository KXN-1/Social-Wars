// enemy.js — Generación procedural de bases enemigas, ataques simulados recibidos y ranking ficticio.
import { CONFIG, BUILDINGS, buildingHp, ENEMY_PREFIX, ENEMY_SUFFIX, FAKE_NAMES } from './data.js';
import { state, completedOf, thLevel } from './state.js';
import { mulberry32, randInt, pick, emit } from './utils.js';
import { canPlace } from './map.js';

/**
 * Genera una base enemiga de un nivel de dificultad dado. La misma semilla produce la misma base.
 * Devuelve { name, level, seed, buildings, defenders, loot, trophies }.
 */
export function generateEnemy(level, seed) {
  const rng = mulberry32(seed);
  const list = [];
  let id = 1;
  const bLevel = () => Math.min(5, 1 + Math.floor((level - 1) / 2) + (rng() < 0.3 ? 1 : 0));
  const add = (type, x, y, lvl = bLevel()) => {
    if (!canPlace(list, type, x, y)) return false;
    const hp = buildingHp(type, lvl);
    list.push({ id: id++, type, x, y, level: lvl, hp, maxHp: hp, alive: true });
    return true;
  };
  const c = 13;
  add('townhall', c, c, Math.min(5, 1 + Math.floor(level / 2)));
  const r = Math.min(6, 3 + Math.floor(level / 3));
  const lo = c - r, hi = c + 2 + r;
  placeTowers(add, level, lo, hi, c);
  if (level >= 2) placeWalls(add, rng, level, lo, hi);
  placeOutside(add, rng, level, lo, hi);
  return {
    name: `${pick(rng, ENEMY_PREFIX)} ${pick(rng, ENEMY_SUFFIX)}`,
    level, seed,
    buildings: list,
    defenders: makeDefenders(rng, level, list),
    loot: {
      gold: Math.round((180 + level * 140) * (0.8 + rng() * 0.4)),
      food: Math.round((180 + level * 140) * (0.8 + rng() * 0.4)),
      wood: Math.round((150 + level * 120) * (0.8 + rng() * 0.4)),
    },
    trophies: 8 + level * 2,
  };
}

/** Torres dentro del anillo: primero esquinas y luego centro de los lados. */
function placeTowers(add, level, lo, hi, c) {
  const count = Math.min(6, Math.ceil(level / 2));
  const spots = [[lo + 1, lo + 1], [hi - 2, hi - 2], [hi - 2, lo + 1], [lo + 1, hi - 2], [c, lo + 1], [c, hi - 2]];
  for (let i = 0; i < count; i++) add('tower', spots[i][0], spots[i][1]);
}

/** Anillo de murallas con algunos huecos (menos huecos cuanto más nivel). */
function placeWalls(add, rng, level, lo, hi) {
  const gap = Math.max(0.04, 0.22 - level * 0.02);
  for (let i = lo; i <= hi; i++) {
    for (const [x, y] of [[i, lo], [i, hi], [lo, i], [hi, i]]) {
      if (rng() > gap) add('wall', x, y, Math.min(5, 1 + Math.floor(level / 3)));
    }
  }
}

/** Productores, almacenes, cuartel y árboles fuera del anillo. */
function placeOutside(add, rng, level, lo, hi) {
  const types = ['farm', 'mine', 'sawmill'];
  const want = [];
  const per = 1 + Math.floor(level / 2);
  types.forEach((t) => { for (let i = 0; i < per; i++) want.push(t); });
  for (let i = 0; i < 1 + Math.floor(level / 3); i++) want.push('storage');
  if (level >= 2) want.push('barracks');
  for (const type of want) {
    for (let tries = 0; tries < 60; tries++) {
      const x = randInt(rng, 2, CONFIG.gridSize - 5), y = randInt(rng, 2, CONFIG.gridSize - 5);
      const s = BUILDINGS[type].size;
      const insideRing = x + s > lo - 1 && x < hi + 2 && y + s > lo - 1 && y < hi + 2;
      if (!insideRing && add(type, x, y)) break;
    }
  }
  for (let i = 0; i < 8; i++) add('tree', randInt(rng, 0, CONFIG.gridSize - 1), randInt(rng, 0, CONFIG.gridSize - 1), 1);
}

/** Tropas defensoras que salen del cuartel enemigo. */
function makeDefenders(rng, level, list) {
  if (!list.some((b) => b.type === 'barracks')) return [];
  const pool = level >= 6 ? ['warrior', 'archer', 'giant', 'mage'] : level >= 4 ? ['warrior', 'archer', 'giant'] : ['warrior', 'archer'];
  const out = [];
  for (let i = 0; i < Math.min(10, level); i++) out.push(pick(rng, pool));
  return out;
}

/** Tres rivales disponibles: dificultad actual, +1 y +2. */
export function enemyChoices() {
  const L = state.campaign;
  return [0, 1, 2].map((i) => generateEnemy(L + i, (state.enemySeed + i * 7919 + L * 104729) >>> 0));
}

/** Busca rivales nuevos. */
export function rerollEnemies() {
  state.enemySeed = Math.floor(Math.random() * 1e9);
}

/** Nivel de la defensa del jugador (para los ataques simulados). */
export function defenseRating() {
  const towers = completedOf('tower').reduce((s, b) => s + b.level * 14, 0);
  const walls = completedOf('wall').reduce((s, b) => s + b.level, 0);
  return towers + walls + thLevel() * 8;
}

/**
 * Simula ataques recibidos mientras el jugador estaba fuera.
 * Aplica pérdidas pequeñas y devuelve una lista de reportes.
 */
export function simulateRaids(elapsedMs) {
  const minutes = elapsedMs / 60000;
  if (minutes < CONFIG.raidMinMinutes || state.player.level < 2) return [];
  const rng = mulberry32(Date.now() >>> 0);
  const n = Math.min(3, 1 + Math.floor(minutes / 120));
  const reports = [];
  for (let i = 0; i < n; i++) {
    const power = (12 + state.player.level * 9) * (0.6 + rng() * 0.8);
    const defense = defenseRating() * (0.7 + rng() * 0.6);
    const rep = { name: pick(rng, FAKE_NAMES), repelled: defense >= power, lost: {}, trophies: 0 };
    if (rep.repelled) {
      rep.trophies = 4;
    } else {
      const pct = 0.02 + rng() * 0.03;
      for (const r of ['gold', 'food', 'wood']) {
        rep.lost[r] = Math.floor(state.res[r] * pct);
        state.res[r] -= rep.lost[r];
      }
      rep.trophies = -Math.min(6, state.player.trophies);
    }
    state.player.trophies += rep.trophies;
    reports.push(rep);
  }
  emit('res');
  return reports;
}

/** Ranking local: jugadores ficticios cuyos trofeos crecen con el tiempo + el jugador. */
export function rankingList() {
  const rng = mulberry32((state.createdAt % 1e9) >>> 0);
  const days = (Date.now() - state.createdAt) / 86400000;
  const rows = FAKE_NAMES.map((name) => {
    const base = randInt(rng, 10, 700);
    const growth = randInt(rng, 5, 45);
    const trophies = Math.floor(base + growth * days);
    return { name, trophies, level: 1 + Math.floor(trophies / 70), me: false };
  });
  rows.push({ name: 'Tú', trophies: state.player.trophies, level: state.player.level, me: true });
  return rows.sort((a, b) => b.trophies - a.trophies);
}

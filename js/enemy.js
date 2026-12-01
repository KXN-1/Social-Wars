// enemy.js — Campamentos invasores procedurales (rivales y campaña), oleadas de defensores,
// ataques simulados recibidos y ranking ficticio.
import { CONFIG, BUILDINGS, ENEMIES, CAMPAIGN, buildingHp, ENEMY_PREFIX, ENEMY_SUFFIX, FAKE_NAMES } from './data.js';
import { state, completedOf, hqLevel } from './state.js';
import { mulberry32, randInt, pick, emit } from './utils.js';
import { canPlace } from './map.js';

/**
 * Genera un campamento invasor. La misma semilla produce siempre el mismo campamento.
 * opts: { name, boss, chapter } para la campaña.
 */
export function generateEnemy(level, seed, opts = {}) {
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
  add('hq', c, c, Math.min(5, 1 + Math.floor(level / 2)));
  const r = Math.min(6, 3 + Math.floor(level / 3));
  const lo = c - r, hi = c + 2 + r;
  const spots = [[lo + 1, lo + 1], [hi - 2, hi - 2], [hi - 2, lo + 1], [lo + 1, hi - 2], [c, lo + 1], [c, hi - 2]];
  for (let i = 0; i < Math.min(6, Math.ceil(level / 2)); i++) add('turret', spots[i][0], spots[i][1]);
  if (level >= 2) {
    const gap = Math.max(0.04, 0.22 - level * 0.02);
    for (let i = lo; i <= hi; i++) {
      for (const [x, y] of [[i, lo], [i, hi], [lo, i], [hi, i]]) if (rng() > gap) add('barrier', x, y, Math.min(5, 1 + Math.floor(level / 3)));
    }
  }
  placeOutside(add, rng, level, lo, hi);
  const name = opts.name || `${pick(rng, ENEMY_PREFIX)} ${pick(rng, ENEMY_SUFFIX)}`;
  return {
    name, level, seed, chapter: opts.chapter ?? null, boss: !!opts.boss,
    buildings: list,
    waves: makeWaves(rng, level, !!opts.boss),
    loot: {
      money: Math.round((180 + level * 140) * (0.8 + rng() * 0.4)),
      rations: Math.round((180 + level * 140) * (0.8 + rng() * 0.4)),
      metal: Math.round((150 + level * 120) * (0.8 + rng() * 0.4)),
    },
    trophies: 8 + level * 2,
  };
}

/** Productores, silos, criadero, radar y generador fuera del anillo; chatarra decorativa. */
function placeOutside(add, rng, level, lo, hi) {
  const want = [];
  const per = 1 + Math.floor(level / 2);
  ['hydro', 'supply', 'foundry'].forEach((t) => { for (let i = 0; i < per; i++) want.push(t); });
  for (let i = 0; i < 1 + Math.floor(level / 3); i++) want.push('depot');
  if (level >= 2) want.push('training');
  if (level >= 3) want.push('radar');
  if (level >= 4) want.push('generator');
  for (const type of want) {
    for (let tries = 0; tries < 60; tries++) {
      const x = randInt(rng, 2, CONFIG.gridSize - 5), y = randInt(rng, 2, CONFIG.gridSize - 5);
      const s = BUILDINGS[type].size;
      const insideRing = x + s > lo - 1 && x < hi + 2 && y + s > lo - 1 && y < hi + 2;
      if (!insideRing && add(type, x, y)) break;
    }
  }
  for (let i = 0; i < 8; i++) add(rng() < 0.5 ? 'container' : 'sandbags', randInt(rng, 0, CONFIG.gridSize - 1), randInt(rng, 0, CONFIG.gridSize - 1), 1);
}

/**
 * Oleadas de invasores que caen del cielo durante el ataque.
 * Devuelve [{ at: segundos desde el primer despliegue, units: [tipo...] }].
 */
function makeWaves(rng, level, boss) {
  const pool = Object.keys(ENEMIES).filter((k) => ENEMIES[k].minLevel <= level);
  const total = Math.min(16, 2 + Math.round(level * 1.3));
  const units = Array.from({ length: total }, () => pick(rng, pool));
  const waves = [];
  for (let i = 0; i < units.length; i += 4) waves.push({ at: 4 + waves.length * 16, units: units.slice(i, i + 4) });
  if (boss) waves.push({ at: 4 + waves.length * 16, units: ['titan'], boss: true });
  return waves;
}

/** Campamento de un capítulo de campaña. */
export function campaignEnemy(i) {
  const ch = CAMPAIGN[i];
  return generateEnemy(ch.level, ch.seed, { name: ch.name, boss: ch.boss, chapter: i });
}

/** Tres campamentos rivales: dificultad actual, +1 y +2. */
export function enemyChoices() {
  const L = state.campaign;
  return [0, 1, 2].map((i) => generateEnemy(L + i, (state.enemySeed + i * 7919 + L * 104729) >>> 0));
}

export function rerollEnemies() {
  state.enemySeed = Math.floor(Math.random() * 1e9);
}

/** Nivel de defensa de la base (para los ataques simulados). */
export function defenseRating() {
  const turrets = completedOf('turret').reduce((s, b) => s + b.level * 14, 0);
  const barriers = completedOf('barrier').reduce((s, b) => s + b.level, 0);
  const radar = completedOf('radar').reduce((s, b) => s + b.level * 6, 0);
  return turrets + barriers + radar + hqLevel() * 8;
}

/** Ataques recibidos mientras el jugador estaba fuera. Aplica pérdidas pequeñas y devuelve reportes. */
export function simulateRaids(elapsedMs) {
  const minutes = elapsedMs / 60000;
  if (minutes < CONFIG.raidMinMinutes || state.player.level < 2) return [];
  const rng = mulberry32(Date.now() >>> 0);
  const n = Math.min(3, 1 + Math.floor(minutes / 120));
  const reports = [];
  for (let i = 0; i < n; i++) {
    const power = (12 + state.player.level * 9) * (0.6 + rng() * 0.8);
    const defense = defenseRating() * (0.7 + rng() * 0.6);
    const rep = { name: `Oleada ${pick(rng, ENEMY_SUFFIX)}`, repelled: defense >= power, lost: {}, trophies: 0 };
    if (rep.repelled) rep.trophies = 4;
    else {
      const pct = 0.02 + rng() * 0.03;
      for (const r of ['money', 'rations', 'metal']) { rep.lost[r] = Math.floor(state.res[r] * pct); state.res[r] -= rep.lost[r]; }
      rep.trophies = -Math.min(6, state.player.trophies);
    }
    state.player.trophies += rep.trophies;
    reports.push(rep);
  }
  emit('res');
  return reports;
}

/** Ranking local de comandantes ficticios. */
export function rankingList() {
  const rng = mulberry32((state.createdAt % 1e9) >>> 0);
  const days = (Date.now() - state.createdAt) / 86400000;
  const rows = FAKE_NAMES.map((name) => {
    const trophies = Math.floor(randInt(rng, 10, 700) + randInt(rng, 5, 45) * days);
    return { name, trophies, level: 1 + Math.floor(trophies / 70), me: false };
  });
  rows.push({ name: 'Tú', trophies: state.player.trophies, level: state.player.level, me: true });
  return rows.sort((a, b) => b.trophies - a.trophies);
}

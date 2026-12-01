// combat-ai.js — IA de combate: objetivos por tipo, caminos A*, separación entre unidades, ataques con
// anticipación, proyectiles, torretas, daño y muertes con efectos.
import { CONFIG, BUILDINGS, TROOPS, ENEMIES, troopStats, turretStats } from './data.js';
import { astar } from './world/paths.js';
import { AIR_Z, muzzleHeight } from './render/unitsArt.js';
import { spawnParticle, burstParticles, damageNumber, addDecal } from './fx/particles.js';
import { addShake } from './render/isometric.js';
import { sfx } from './audio.js';
import { emit, dist } from './utils.js';

/** Estado de la batalla en curso (lo leen render, interfaz y combat.js). */
export const battle = { active: false };

const N = CONFIG.gridSize;
export const isUnit = (o) => o && o.team !== undefined;
export const isDecor = (b) => !!BUILDINGS[b.type].decor;
export const countable = (b) => !isDecor(b) && b.type !== 'barrier';
const WINDUP = 0.12;

export function rectDist(x, y, b) {
  const s = BUILDINGS[b.type].size;
  return Math.hypot(Math.max(b.x - x, 0, x - (b.x + s)), Math.max(b.y - y, 0, y - (b.y + s)));
}

export function targetPos(t) {
  if (isUnit(t)) return { x: t.x, y: t.y };
  const s = BUILDINGS[t.type].size;
  return { x: t.x + s / 2, y: t.y + s / 2 };
}

const distTo = (u, t) => (isUnit(t) ? dist(u.x, u.y, t.x, t.y) : rectDist(u.x, u.y, t));

function nearest(u, list) {
  let best = null, bd = Infinity;
  for (const t of list) { const d = distTo(u, t); if (d < bd) { bd = d; best = t; } }
  return best;
}

/** Crea una unidad. team: 'att' (jugador) | 'def' (invasores). */
export function spawnUnit(type, team, x, y, lvl, dmgBonus = 0) {
  const st = troopStats(type, lvl, dmgBonus);
  const body = TROOPS[type] ? (type === 'tank' || type === 'drone' ? 'robot' : 'human') : ENEMIES[type].body;
  const u = {
    id: battle.unitId++, type, team, x, y, st, hp: st.hp, maxHp: st.hp, body, air: !!st.air, boss: !!st.boss,
    target: null, path: [], repath: 0, cd: Math.random() * 0.5, atkT: 9, pending: null,
    alive: true, deadT: 0, moving: false, walkPhase: Math.random() * 6, facing: 1, flash: 0, push: { x: 0, y: 0 }, scale: 1, jump: 0,
  };
  battle.units.push(u);
  return u;
}

// ================= OBJETIVOS =================

const canHit = (u, t) => !(isUnit(t) && t.air && u.st.range < 1.5);

/** Objetivo según el tipo de unidad. */
function findTarget(u) {
  const foes = battle.units.filter((o) => o.alive && o.team !== u.team && canHit(u, o));
  if (u.team === 'def') return enemyPriority(u, foes);
  const near = foes.filter((o) => dist(u.x, u.y, o.x, o.y) < (u.type === 'sniper' ? 6 : 3.5));
  if (near.length && u.type !== 'tank') {
    const air = near.filter((o) => o.air);
    return nearest(u, u.type === 'sniper' && air.length ? air : near);
  }
  const alive = battle.buildings.filter((b) => b.alive && countable(b));
  if (u.st.prefersDefense) {
    const defs = alive.filter((b) => BUILDINGS[b.type].defense);
    if (defs.length) return nearest(u, defs);
  }
  return nearest(u, alive) || nearest(u, foes);
}

/** Prioridades de los invasores (ver ENEMIES[*].target en data.js). */
function enemyPriority(u, foes) {
  if (!foes.length) return null;
  const by = {
    heaviest: () => nearest(u, foes.filter((o) => o.maxHp >= 300).concat()) || nearest(u, foes),
    fragile: () => nearest(u, foes.filter((o) => o.maxHp <= 90)) || nearest(u, foes),
    air: () => nearest(u, foes.filter((o) => o.air)) || nearest(u, foes),
    cluster: () => foes.reduce((best, o) => {
      const n = foes.filter((p) => dist(o.x, o.y, p.x, p.y) < 1.6).length;
      return !best || n > best.n ? { o, n } : best;
    }, null).o,
    strongest: () => foes.reduce((a, b) => (b.hp > a.hp ? b : a)),
    nearest: () => nearest(u, foes),
  };
  return (by[u.st.target] || by.nearest)();
}

// ================= MOVIMIENTO =================

/** Coste de paso para la infantería: edificios bloquean; barreras se pueden atravesar rompiéndolas. */
function navCost(x, y) {
  const v = battle.nav[y * N + x];
  return v === 0 ? 1 : v === 1 ? 6 : Infinity;
}

/** Recalcula la rejilla de navegación (0 libre, 1 barrera, 2 edificio). */
export function rebuildNav() {
  const g = new Uint8Array(N * N);
  for (const b of battle.buildings) {
    if (!b.alive || isDecor(b)) continue;
    const s = BUILDINGS[b.type].size, v = b.type === 'barrier' ? 1 : 2;
    for (let x = b.x; x < b.x + s; x++) for (let y = b.y; y < b.y + s; y++) g[y * N + x] = v;
  }
  battle.nav = g;
  battle.navVersion = (battle.navVersion || 0) + 1;
}

function computePath(u) {
  const t = u.target, tp = targetPos(t), r = u.st.range;
  const goal = (x, y) => (isUnit(t) ? dist(x + 0.5, y + 0.5, t.x, t.y) : rectDist(x + 0.5, y + 0.5, t)) <= r + 0.2;
  const cost = (x, y) => (goal(x, y) ? 1 : navCost(x, y));
  const p = astar(u.x, u.y, cost, goal, tp.x, tp.y, 1800);
  u.path = p ? p.slice(1).map((n) => ({ x: n.x + 0.5, y: n.y + 0.5 })) : [];
  u.navVersion = battle.navVersion;
}

function barrierAt(x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  return battle.buildings.find((b) => b.alive && b.type === 'barrier' && b.x === tx && b.y === ty) || null;
}

function moveUnit(u, dt) {
  const tp = targetPos(u.target);
  let wx = tp.x, wy = tp.y;
  if (!u.air) {
    u.repath -= dt;
    if (u.repath <= 0 || u.navVersion !== battle.navVersion || u.pathTarget !== u.target) {
      computePath(u); u.repath = 1.5; u.pathTarget = u.target;
    }
    if (u.path.length) {
      const n = u.path[0];
      if (dist(u.x, u.y, n.x, n.y) < 0.15) u.path.shift();
      if (u.path.length) { wx = u.path[0].x; wy = u.path[0].y; }
    }
  }
  const d = dist(u.x, u.y, wx, wy) || 1;
  const step = u.st.speed * dt;
  const nx = u.x + ((wx - u.x) / d) * step, ny = u.y + ((wy - u.y) / d) * step;
  if (!u.air && u.team === 'att' && u.target.type !== 'barrier') {
    const w = barrierAt(nx, ny);
    if (w) { u.target = w; return; }
  }
  if (Math.abs(nx - u.x - (ny - u.y)) > 0.001) u.facing = nx - u.x - (ny - u.y) > 0 ? 1 : -1;
  u.x = nx; u.y = ny;
  u.moving = true;
  u.walkPhase += dt * (6 + u.st.speed * 4);
}

/** Separación: las unidades se empujan un poco para no amontonarse. */
function separate(dt) {
  const us = battle.units;
  for (let i = 0; i < us.length; i++) {
    const a = us[i];
    if (!a.alive || a.air) continue;
    for (let j = i + 1; j < us.length; j++) {
      const b = us[j];
      if (!b.alive || b.air) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = 0.45 * ((a.boss || b.boss) ? 2.5 : 1);
      if (d > 0.0001 && d < min) {
        const k = ((min - d) / d) * 0.5 * Math.min(1, dt * 10);
        a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
      }
    }
  }
}

// ================= ACTUALIZACIÓN =================

/** Avanza todas las unidades. */
export function updateUnits(dt) {
  for (const u of battle.units) {
    u.flash = Math.max(0, u.flash - dt);
    u.push.x *= Math.max(0, 1 - dt * 10); u.push.y *= Math.max(0, 1 - dt * 10);
    u.atkT += dt;
    if (u.jump > 0) { u.jumpV = (u.jumpV || 0) - 900 * dt; u.jump = Math.max(0, u.jump + u.jumpV * dt); }
    if (u.scale !== 1) u.scale += (1 - u.scale) * Math.min(1, dt * 8);
    if (!u.alive) { u.deadT += dt; continue; }
    if (u.spawnLock > 0) { u.spawnLock -= dt; continue; }
    if (u.pending) { u.pending.t -= dt; if (u.pending.t <= 0) { fireAttack(u, u.pending.target); u.pending = null; } continue; }
    if (!u.target || !u.target.alive) { u.target = findTarget(u); u.path = []; }
    else if (u.team === 'att' && !isUnit(u.target) && (u.retarget = (u.retarget || 0) - dt) <= 0) {
      u.retarget = 0.6;
      const foe = nearest(u, battle.units.filter((o) => o.alive && o.team === 'def' && canHit(u, o) && dist(u.x, u.y, o.x, o.y) < 2.5));
      if (foe && u.type !== 'tank') u.target = foe;
    }
    if (!u.target) { u.moving = false; continue; }
    if (distTo(u, u.target) > u.st.range) { moveUnit(u, dt); continue; }
    u.moving = false;
    const tp = targetPos(u.target);
    if (Math.abs(tp.x - u.x - (tp.y - u.y)) > 0.01) u.facing = tp.x - u.x - (tp.y - u.y) > 0 ? 1 : -1;
    u.cd -= dt;
    if (u.cd <= 0) { u.cd = 1 / u.st.attackRate; u.atkT = 0; u.pending = { t: WINDUP, target: u.target }; }
  }
  separate(dt);
  battle.units = battle.units.filter((u) => u.alive || u.deadT < 0.6);
}

/** Lanza el ataque al terminar la anticipación. */
function fireAttack(u, t) {
  if (!t.alive) return;
  const tp = targetPos(t), st = u.st, mz = muzzleHeight(u.type);
  const kind = st.projectile || (st.range <= 1.2 ? 'melee' : 'bullet');
  if (kind === 'melee') {
    applyHit(u, t, tp);
    burstParticles('spark', tp.x, tp.y, 4, { z: 14, up: 50, spread: 1 });
    sfx(u.body === 'organic' ? 'roar' : 'hit');
    return;
  }
  const tz = isUnit(t) ? (AIR_Z[t.type] || 0) + 12 : 18;
  fireProjectile(u.x, u.y, mz, tp.x, tp.y, tz, kind, () => applyHit(u, t, tp));
  if (kind === 'bullet') spawnParticle('shell', u.x, u.y, { z: mz - 4, vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.5) * 1.5, vz: 80 });
  sfx(kind === 'bullet' ? (u.type === 'sniper' ? 'sniper' : 'shot') : kind === 'plasma' ? 'laser' : kind === 'grenade' ? 'thump' : 'cannon');
}

/** Multiplicador piedra-papel-tijera. */
function bonusMult(bonus, t) {
  if (!bonus) return 1;
  if (isUnit(t)) return bonus[t.type] || 1;
  if (t.type === 'barrier') return bonus.barrier || 1;
  return bonus.building || 1;
}

function applyHit(u, t, p) {
  const st = u.st;
  if (!st.splash) { damage(t, st.damage * bonusMult(st.bonus, t), u); return; }
  explosion(p.x, p.y, st.splash, (v) => st.damage * bonusMult(st.bonus, v), u.team, u);
}

/** Explosión de área: daña unidades enemigas (y edificios si la provoca el jugador). */
export function explosion(x, y, radius, dmgFn, team, src = null) {
  burstParticles('fire', x, y, 8, { spread: radius, up: 70 });
  burstParticles('blacksmoke', x, y, 4, { spread: radius * 0.6, up: 30 });
  spawnParticle('flash', x, y, { z: 10 });
  addDecal('scorch', x, y, radius);
  addShake(radius * 2);
  sfx('boom');
  for (const o of battle.units) if (o.alive && o.team !== team && dist(o.x, o.y, x, y) <= radius) damage(o, dmgFn(o), src);
  if (team === 'att') for (const b of battle.buildings) if (b.alive && !isDecor(b) && rectDist(x, y, b) <= radius * 0.6) damage(b, dmgFn(b), src);
}

/** Aplica daño a una unidad o edificio, con número flotante, parpadeo y empuje. */
export function damage(t, amount, src = null) {
  if (!t.alive || amount <= 0) return;
  t.hp -= amount;
  const p = targetPos(t);
  damageNumber(p.x, p.y, isUnit(t) ? 40 + (AIR_Z[t.type] || 0) : 50, amount, isUnit(t) && t.team === 'att' ? '#ff8a80' : '#fff59d');
  if (isUnit(t)) {
    t.flash = 0.12;
    if (src) { const d = dist(src.x, src.y, t.x, t.y) || 1; t.push.x += ((t.x - src.x) / d) * 6; t.push.y += ((t.y - src.y) / d) * 3; }
  }
  if (t.hp > 0) return;
  t.alive = false;
  if (isUnit(t)) unitDeath(t);
  else emit('buildingDestroyed', t);
}

/** Muerte: orgánicos se desintegran; robots y ciborgs explotan con chispas y piezas; humanos caen. */
function unitDeath(u) {
  const z = (AIR_Z[u.type] || 0) + 10;
  if (u.body === 'organic') {
    burstParticles('goo', u.x, u.y, 14, { z, up: 90 });
    burstParticles('dust', u.x, u.y, 6, { z: 5, up: 20 });
    sfx('roar');
  } else if (u.body === 'robot' || u.body === 'cyborg') {
    burstParticles('spark', u.x, u.y, 16, { z, up: 140, spread: 2 });
    burstParticles('debris', u.x, u.y, u.boss ? 30 : 8, { z, up: 160, spread: 2 });
    burstParticles('blacksmoke', u.x, u.y, 4, { z, up: 30 });
    spawnParticle('flash', u.x, u.y, { z });
    addShake(u.boss ? 12 : 2);
    sfx('boom');
  } else {
    burstParticles('dust', u.x, u.y, 6, { z: 4, up: 30 });
  }
  if (u.boss) emit('bossDown', u);
}

// ================= TORRETAS =================

export function updateTurrets(dt) {
  for (const b of battle.buildings) {
    if (!b.alive || !BUILDINGS[b.type].defense) continue;
    const ts = turretStats(b.level), c = targetPos(b);
    b.recoil = Math.max(0, (b.recoil || 0) - dt * 4);
    const t = nearest({ x: c.x, y: c.y }, battle.units.filter((u) => u.alive && u.team === 'att' && dist(u.x, u.y, c.x, c.y) <= ts.range));
    if (!t) continue;
    const want = Math.atan2(t.y - c.y, t.x - c.x);
    let da = want - (b.angle ?? want);
    da = Math.atan2(Math.sin(da), Math.cos(da));
    b.angle = (b.angle ?? want) + da * Math.min(1, dt * 8);
    b.cd = (b.cd || 0) - dt;
    if (b.cd > 0 || Math.abs(da) > 0.5) continue;
    b.cd = 1 / ts.fireRate;
    b.recoil = 1;
    const tz = (AIR_Z[t.type] || 0) + 12;
    if (ts.kind === 'laser') {
      battle.beams.push({ x: c.x, y: c.y, z: 30, tx: t.x, ty: t.y, tz, t: 0 });
      damage(t, ts.damage, b); sfx('laser');
    } else if (ts.kind === 'missile') {
      fireProjectile(c.x, c.y, 30, t.x, t.y, tz, 'missile', () => explosion(t.x, t.y, ts.splash, () => ts.damage, 'def', b));
      sfx('rocket');
    } else {
      fireProjectile(c.x, c.y, 26, t.x, t.y, tz, 'bullet', () => damage(t, ts.damage, b));
      sfx('mg');
    }
  }
}

// ================= PROYECTILES =================

const SPEED = { bullet: 22, shell: 14, grenade: 6, plasma: 9, missile: 8 };

export function fireProjectile(x, y, z, tx, ty, tz, kind, onHit) {
  const dur = Math.max(0.08, dist(x, y, tx, ty) / SPEED[kind]);
  battle.projectiles.push({ x, y, z, tx, ty, tz, kind, t: 0, dur, onHit, arc: kind === 'grenade' ? 60 : kind === 'missile' ? 30 : kind === 'shell' ? 12 : 0 });
}

/** Posición actual de un proyectil (con arco). */
export function projectilePos(p) {
  const k = Math.min(1, p.t / p.dur);
  return { x: p.x + (p.tx - p.x) * k, y: p.y + (p.ty - p.y) * k, z: p.z + (p.tz - p.z) * k + Math.sin(k * Math.PI) * p.arc };
}

export function updateProjectiles(dt) {
  for (const p of battle.projectiles) {
    p.t += dt;
    if (p.kind === 'missile' || p.kind === 'shell') { const q = projectilePos(p); spawnParticle('smoke', q.x, q.y, { z: q.z, size: 3, life: 0.6 }); }
    if (p.t >= p.dur && !p.done) {
      p.done = true;
      if (!battle.ended) p.onHit();
      if (p.kind !== 'bullet') burstParticles('spark', p.tx, p.ty, 5, { z: p.tz, up: 60 });
      if (p.kind === 'shell' || p.kind === 'grenade') addDecal('crater', p.tx, p.ty, 0.6);
    }
  }
  battle.projectiles = battle.projectiles.filter((p) => !p.done);
  for (const b of battle.beams) b.t += dt;
  battle.beams = battle.beams.filter((b) => b.t < 0.15);
}

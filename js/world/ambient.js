// world/ambient.js — Vida de la base: soldados que patrullan y hacen guardia, helicópteros que pasan,
// nubes con sombra y ciclo de día/noche.
import { CONFIG } from '../data.js';
import { PAL, OUTLINE_W } from '../render/palette.js';
import { gridToWorld } from '../render/isometric.js';
import { astar, occupancy } from './paths.js';
import { clamp } from '../utils.js';

const N = CONFIG.gridSize;
export const ambient = { soldiers: [], heli: null, heliTimer: 12, clouds: [], occ: null };

/** Prepara patrullas y nubes. */
export function initAmbient(count = 5) {
  ambient.soldiers = [];
  for (let i = 0; i < count; i++) {
    ambient.soldiers.push({ id: 900 + i, type: 'soldier', team: 'amb', x: 12 + Math.random() * 6, y: 12 + Math.random() * 6, hp: 1, maxHp: 1, path: [], wait: Math.random() * 3, facing: 1, walkPhase: 0, moving: false, alive: true });
  }
  ambient.clouds = Array.from({ length: 4 }, (_, i) => ({ x: -10 + i * 12, y: Math.random() * N, r: 2.5 + Math.random() * 2.5, speed: 0.25 + Math.random() * 0.2 }));
}

/** Recalcula los obstáculos (al cambiar los edificios). */
export function refreshAmbient(buildings) {
  ambient.occ = occupancy(buildings);
}

function newPatrolTarget(s, roads, unlocked) {
  const candidates = [];
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(Math.random() * N), y = Math.floor(Math.random() * N);
    if (ambient.occ && ambient.occ[y * N + x]) continue;
    if (!unlocked(x, y)) continue;
    if (roads && roads[y * N + x]) return { x, y };
    candidates.push({ x, y });
  }
  return candidates[0] || null;
}

/** Avanza patrullas, helicóptero y nubes. */
export function updateAmbient(dt, roads, unlocked) {
  for (const s of ambient.soldiers) {
    if (s.wait > 0) { s.wait -= dt; s.moving = false; continue; }
    if (!s.path.length) {
      const t = newPatrolTarget(s, roads, unlocked);
      const occ = ambient.occ;
      const path = t && occ ? astar(s.x, s.y, (x, y) => (occ[y * N + x] ? Infinity : 1), (x, y) => x === t.x && y === t.y, t.x, t.y, 900) : null;
      s.path = path ? path.slice(1) : [];
      if (!s.path.length) { s.wait = 1 + Math.random() * 2; continue; }
    }
    const p = s.path[0], tx = p.x + 0.5, ty = p.y + 0.5;
    const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { s.path.shift(); if (!s.path.length) s.wait = 2 + Math.random() * 4; continue; }
    const step = Math.min(d, 0.9 * dt);
    s.x += (dx / d) * step; s.y += (dy / d) * step;
    s.moving = true; s.walkPhase += dt * 9;
    if (Math.abs(dx - dy) > 0.01) s.facing = dx - dy > 0 ? 1 : -1;
  }
  ambient.heliTimer -= dt;
  if (!ambient.heli && ambient.heliTimer <= 0) {
    const fromLeft = Math.random() < 0.5;
    ambient.heli = { x: fromLeft ? -14 : N + 14, y: 4 + Math.random() * (N - 8), vx: fromLeft ? 3.2 : -3.2, vy: (Math.random() - 0.5) * 0.8 };
    ambient.heliTimer = 35 + Math.random() * 30;
  }
  const h = ambient.heli;
  if (h) { h.x += h.vx * dt; h.y += h.vy * dt; if (h.x < -16 || h.x > N + 16) ambient.heli = null; }
  for (const c of ambient.clouds) { c.x += c.speed * dt; c.y -= c.speed * 0.3 * dt; if (c.x > N + 14) { c.x = -14; c.y = Math.random() * N + 6; } }
}

/** Factor de noche (0 = día, 1 = noche cerrada) según la hora real. */
export function nightFactor() {
  if (new URLSearchParams(location.search).has('dia')) return 0;   // ?dia fuerza el día (útil para capturas)
  if (new URLSearchParams(location.search).has('noche')) return 1; // ?noche fuerza la noche
  const t = ((Date.now() / 60000) % CONFIG.dayLengthMin) / CONFIG.dayLengthMin;
  const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  return ss(0.5, 0.62, t) - ss(0.9, 1.0, t);
}

/** Helicóptero que cruza (con sombra en el suelo). */
export function drawHelicopter(ctx, h, z = 110) {
  const p = gridToWorld(h.x, h.y), dir = h.vx > 0 ? 1 : -1;
  ctx.fillStyle = 'rgba(20,30,10,0.22)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(p.x, p.y - z); ctx.scale(dir, 1);
  ctx.lineCap = 'round';
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(-34, -6); ctx.stroke();
  ctx.strokeStyle = PAL.olive; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(4, 0, 18, 10, 0, 0, Math.PI * 2); ctx.fillStyle = PAL.olive; ctx.fill();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = OUTLINE_W; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(12, -2, 7, 5, 0, 0, Math.PI * 2); ctx.fillStyle = PAL.glass; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(16, 12); ctx.moveTo(-2, 10); ctx.lineTo(-2, 12); ctx.moveTo(12, 10); ctx.lineTo(12, 12); ctx.stroke();
  const k = Math.cos(performance.now() / 25) * 30;
  ctx.fillStyle = 'rgba(220,230,235,0.4)'; ctx.beginPath(); ctx.ellipse(4, -12, 32, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4 - k, -12); ctx.lineTo(4 + k, -12); ctx.stroke();
  ctx.beginPath(); ctx.arc(-34, -6, 6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(220,230,235,0.4)'; ctx.fill();
  ctx.restore();
}

/** Sombras de nubes sobre el suelo. */
export function drawCloudShadows(ctx) {
  ctx.fillStyle = 'rgba(20,40,60,0.10)';
  for (const c of ambient.clouds) {
    const p = gridToWorld(c.x, c.y);
    for (const [dx, dy, k] of [[0, 0, 1], [c.r * 18, 6, 0.7], [-c.r * 16, 4, 0.6]]) {
      ctx.beginPath(); ctx.ellipse(p.x + dx, p.y + dy, c.r * 34 * k, c.r * 14 * k, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

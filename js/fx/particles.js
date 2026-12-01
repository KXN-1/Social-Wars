// fx/particles.js — Partículas (humo, chispas, polvo, piezas, casquillos, destellos, números de daño) y
// marcas en el suelo (cráteres, quemaduras). Posiciones en casillas (x, y) + altura z en píxeles.
import { gridToWorld } from '../render/isometric.js';
import { PAL } from '../render/palette.js';

const MAX_PARTICLES = 700;
const parts = [];
const decals = [];

/** Recetas de cada tipo de partícula. */
const KINDS = {
  smoke: { life: 1.8, size: [5, 10], grow: 9, gravity: -14, drag: 0.6, colors: ['rgba(90,90,95,0.45)', 'rgba(140,140,145,0.4)'] },
  blacksmoke: { life: 2.2, size: [7, 12], grow: 12, gravity: -18, drag: 0.5, colors: ['rgba(30,30,32,0.55)', 'rgba(55,50,50,0.5)'] },
  steam: { life: 1.4, size: [4, 8], grow: 10, gravity: -16, drag: 0.6, colors: ['rgba(240,245,250,0.55)'] },
  dust: { life: 0.9, size: [4, 8], grow: 10, gravity: -2, drag: 2.2, colors: ['rgba(190,160,110,0.55)', 'rgba(160,135,95,0.5)'] },
  spark: { life: 0.45, size: [1.5, 2.5], grow: -2, gravity: 160, drag: 0.4, colors: ['#fff3a0', '#ffb02e'], glow: true },
  fire: { life: 0.6, size: [4, 7], grow: -5, gravity: -30, drag: 0.8, colors: ['rgba(255,170,40,0.8)', 'rgba(255,90,30,0.7)'], glow: true },
  flash: { life: 0.18, size: [16, 24], grow: 40, gravity: 0, drag: 0, colors: ['rgba(255,240,170,0.9)'], glow: true },
  debris: { life: 1.1, size: [2.5, 4.5], grow: 0, gravity: 220, drag: 0.2, colors: [PAL.metalDark, PAL.concrete, PAL.rock], solid: true },
  shell: { life: 0.6, size: [1.2, 1.8], grow: 0, gravity: 260, drag: 0.1, colors: ['#e8c35a'], solid: true },
  goo: { life: 0.8, size: [2.5, 4], grow: -2, gravity: 140, drag: 0.3, colors: ['#9fd34a', '#6fae2e'], solid: true },
  coin: { life: 0.8, size: [2.5, 3.5], grow: 0, gravity: 150, drag: 0.2, colors: ['#ffe36a'], glow: true },
  text: { life: 0.9, size: [1, 1], grow: 0, gravity: -40, drag: 1.5, colors: ['#ffffff'] },
};

/** Crea una partícula. opts: { z, vx, vy, vz, text, color, size, life } */
export function spawnParticle(kind, x, y, opts = {}) {
  const k = KINDS[kind];
  if (!k || parts.length >= MAX_PARTICLES) return;
  const r = Math.random;
  parts.push({
    kind, x, y, z: opts.z ?? 0,
    vx: opts.vx ?? 0, vy: opts.vy ?? 0, vz: opts.vz ?? 0,
    life: opts.life ?? k.life * (0.8 + r() * 0.4), t: 0,
    size: opts.size ?? k.size[0] + r() * (k.size[1] - k.size[0]),
    color: opts.color ?? k.colors[Math.floor(r() * k.colors.length)],
    text: opts.text, rot: r() * 6,
  });
}

/** Ráfaga de n partículas con velocidad aleatoria. spread en casillas/s, up = velocidad vertical en px/s. */
export function burstParticles(kind, x, y, n, opts = {}) {
  const spread = opts.spread ?? 1.5, up = opts.up ?? 60;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = Math.random() * spread;
    spawnParticle(kind, x, y, { z: opts.z ?? 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: up * (0.4 + Math.random()), color: opts.color });
  }
}

/** Número de daño flotante. */
export function damageNumber(x, y, z, amount, color = '#ffffff') {
  spawnParticle('text', x, y, { z, vz: 30, text: String(Math.round(amount)), color });
}

/** Marca en el suelo: 'crater' | 'scorch'. */
export function addDecal(kind, x, y, size = 1) {
  decals.push({ kind, x, y, size, t: 0, life: kind === 'crater' ? 40 : 20 });
  if (decals.length > 80) decals.shift();
}

export function updateParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i], k = KINDS[p.kind];
    p.t += dt;
    if (p.t >= p.life) { parts.splice(i, 1); continue; }
    p.vz -= k.gravity * dt;
    p.z += p.vz * dt;
    const d = Math.max(0, 1 - k.drag * dt);
    p.vx *= d; p.vy *= d;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (k.solid && p.z < 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; }
    p.size = Math.max(0.5, p.size + k.grow * dt);
    p.rot += dt * 6;
  }
  for (let i = decals.length - 1; i >= 0; i--) { decals[i].t += dt; if (decals[i].t > decals[i].life) decals.splice(i, 1); }
}

/** Dibuja las marcas del suelo (antes que edificios y unidades). */
export function drawDecals(ctx) {
  for (const d of decals) {
    const p = gridToWorld(d.x, d.y);
    const a = Math.min(1, (d.life - d.t) / 3);
    ctx.globalAlpha = a;
    if (d.kind === 'crater') {
      ctx.fillStyle = 'rgba(70,55,40,0.75)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 16 * d.size, 8 * d.size, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(30,25,20,0.7)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 10 * d.size, 5 * d.size, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(150,120,80,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 1, 16 * d.size, 8 * d.size, 0, Math.PI, 0); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(25,20,15,0.45)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 12 * d.size, 6 * d.size, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** Dibuja las partículas (encima de todo lo demás). */
export function drawParticles(ctx) {
  for (const p of parts) {
    const k = KINDS[p.kind], w = gridToWorld(p.x, p.y);
    const a = 1 - p.t / p.life;
    if (p.kind === 'text') {
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.font = 'bold 13px "Arial Black", Impact, sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = PAL.outline;
      ctx.strokeText(p.text, w.x, w.y - p.z);
      ctx.fillStyle = p.color; ctx.fillText(p.text, w.x, w.y - p.z);
      continue;
    }
    ctx.globalAlpha = k.solid ? Math.min(1, a * 2) : a;
    if (k.glow) ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = p.color;
    if (k.solid) {
      ctx.save(); ctx.translate(w.x, w.y - p.z); ctx.rotate(p.rot);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(w.x, w.y - p.z, p.size, 0, Math.PI * 2); ctx.fill();
    }
    if (k.glow) ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}

/** Borra todo (al entrar o salir de un ataque). */
export function clearParticles() {
  parts.length = 0;
  decals.length = 0;
}

export const particleCount = () => parts.length;

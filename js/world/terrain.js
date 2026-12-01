// world/terrain.js — Generación del mapa por semilla y su dibujo en una capa cacheada.
// Centro jugable 30×30; alrededor, terreno decorativo: mar con playa (suroeste), pista de aterrizaje y río
// (sureste), colinas con acantilados y bosque (noroeste), bosque con hangares (noreste) y niebla en el borde.
import { CONFIG } from '../data.js';
import { PAL } from '../render/palette.js';
import { TILE_W, TILE_H, gridToWorld } from '../render/isometric.js';
import { makeCanvas, valueNoise, fbm, fillPoly } from '../render/textures.js';
import { box, quonset, isoP } from '../render/shapes.js';
import { shade, mulberry32, clamp } from '../utils.js';

const N = CONFIG.gridSize, B = CONFIG.worldBorder;
const LO = -B, HI = N + B;
const ELEV = 14; // píxeles por nivel de altura

/** Tipo y altura de cada casilla del mundo. */
function classify(gx, gy, nz, mode) {
  const inside = gx >= 0 && gy >= 0 && gx < N && gy < N;
  const n = fbm(nz, gx * 0.18, gy * 0.18, 3);
  if (inside) return { k: mode === 'enemy' && n > 0.62 ? 'scorch' : n > 0.7 ? 'dry' : 'grass', e: 0, n };
  if (gy >= N) {
    const shore = N + 1.5 + n * 2.5;
    if (gy > shore + 3) return { k: 'deep', e: 0, n };
    if (gy > shore) return { k: 'water', e: 0, n };
    return { k: 'sand', e: 0, n };
  }
  if (gx >= N) {
    const river = N + 5 + Math.sin(gy * 0.35) * 1.2;
    if (Math.abs(gx - river) < 1.1) return { k: 'water', e: 0, n };
    if (Math.abs(gx - river) < 1.6) return { k: 'sand', e: 0, n };
    if (gx >= N + 1 && gx <= N + 2 && gy >= 2 && gy <= N - 3) return { k: 'strip', e: 0, n };
    return { k: gx > river ? 'forest' : 'grass', e: 0, n };
  }
  if (gx < 0) {
    const e = clamp(Math.floor(-gx / 3 + n * 1.6 - 0.4), 0, 3);
    return { k: e >= 2 ? 'rock' : n > 0.45 ? 'forest' : 'grass', e, n };
  }
  const e = clamp(Math.floor((-gy - 4) / 3 + n), 0, 2);
  return { k: -gy > 3 && n > 0.38 ? 'forest' : 'grass', e, n };
}

/** Color de la parte superior de una casilla. */
function tileColor(t, gx, gy, mode) {
  const v = (t.n - 0.5) * 0.18 + (((gx * 7 + gy * 13) % 5) - 2) * 0.012;
  const enemyTint = mode === 'enemy';
  switch (t.k) {
    case 'grass': case 'forest': return shade(enemyTint ? '#8aa646' : PAL.grass, v);
    case 'dry': return shade(enemyTint ? '#a99c5a' : '#9cc256', v);
    case 'scorch': return shade('#6e6250', v);
    case 'sand': return shade(PAL.sand, v * 0.5);
    case 'water': return shade(PAL.water, v * 0.4);
    case 'deep': return shade(PAL.waterDeep, v * 0.3);
    case 'rock': return shade('#7f8a6a', v);
    case 'strip': return shade(PAL.asphalt, v * 0.3);
    default: return PAL.grass;
  }
}

/** Genera el terreno y lo dibuja en un canvas. Devuelve { canvas, ox, oy }. */
export function generateTerrain(seed, mode = 'ally') {
  const nz = valueNoise(seed);
  const rng = mulberry32(seed + 5);
  const padTop = 120, pad = 40;
  const W = (HI - LO) * TILE_W + pad * 2, H = (HI - LO) * TILE_H + padTop + pad;
  const canvas = makeCanvas(W, H);
  const g = canvas.getContext('2d');
  const ox = W / 2, oy = padTop - gridToWorld(LO, LO).y;
  g.translate(ox, oy);
  g.lineJoin = 'round';
  g.fillStyle = '#9fc7d8';
  g.fillRect(-ox, -oy, W, H);
  const grid = new Map();
  for (let gx = LO; gx < HI; gx++) for (let gy = LO; gy < HI; gy++) grid.set(gx * 1000 + gy, classify(gx, gy, nz, mode));
  const get = (x, y) => grid.get(x * 1000 + y);
  // Pintado de atrás hacia delante (diagonales x + y)
  for (let s = LO * 2; s <= (HI - 1) * 2; s++) {
    for (let gx = LO; gx < HI; gx++) {
      const gy = s - gx;
      if (gy < LO || gy >= HI) continue;
      const t = get(gx, gy);
      drawTile(g, gx, gy, t, tileColor(t, gx, gy, mode), get);
      if (t.k === 'forest' && rng() < 0.75) drawTree(g, gx + 0.3 + rng() * 0.4, gy + 0.3 + rng() * 0.4, t.e * ELEV, rng);
      else if (t.k === 'grass' && (gx < 0 || gy < 0 || gx >= N) && rng() < 0.08) drawTree(g, gx + 0.5, gy + 0.5, t.e * ELEV, rng);
      else if (t.k === 'rock' && rng() < 0.25) drawRock(g, gx + 0.5, gy + 0.5, t.e * ELEV, rng);
    }
  }
  drawGroundDetails(g, nz, rng, get, mode);
  drawProps(g, mode);
  drawFog(g);
  return { canvas, ox, oy };
}

/** Casilla con su altura: caras de acantilado y cara superior. */
function drawTile(g, gx, gy, t, color, get) {
  const z = t.e * ELEV;
  const top = [isoW(gx, gy, z), isoW(gx + 1, gy, z), isoW(gx + 1, gy + 1, z), isoW(gx, gy + 1, z)];
  if (z > 0) {
    const fr = get(gx, gy + 1), rr = get(gx + 1, gy);
    if (!fr || fr.e < t.e) fillPoly(g, [isoW(gx, gy + 1, z), isoW(gx + 1, gy + 1, z), isoW(gx + 1, gy + 1, 0), isoW(gx, gy + 1, 0)], '#9a8f7c');
    if (!rr || rr.e < t.e) fillPoly(g, [isoW(gx + 1, gy, z), isoW(gx + 1, gy + 1, z), isoW(gx + 1, gy + 1, 0), isoW(gx + 1, gy, 0)], '#6f6556');
  }
  fillPoly(g, top, color, false);
  if (t.k === 'grass' || t.k === 'dry' || t.k === 'forest') {
    // Briznas de pasto
    g.strokeStyle = shade(color, -0.18); g.lineWidth = 1;
    const c = isoW(gx + 0.5, gy + 0.5, z);
    for (let i = 0; i < 3; i++) {
      const dx = ((gx * 31 + gy * 17 + i * 13) % 40) - 20, dy = ((gx * 11 + gy * 29 + i * 7) % 14) - 7;
      g.beginPath(); g.moveTo(c.x + dx, c.y + dy); g.lineTo(c.x + dx + 1, c.y + dy - 3); g.stroke();
    }
  }
  if (t.k === 'water' || t.k === 'deep') {
    const up = get(gx, gy - 1), lf = get(gx - 1, gy);
    g.strokeStyle = 'rgba(230,248,255,0.85)'; g.lineWidth = 2.5;
    if (up && up.k === 'sand') { g.beginPath(); g.moveTo(top[0].x, top[0].y + 2); g.lineTo(top[1].x, top[1].y + 2); g.stroke(); }
    if (lf && lf.k === 'sand') { g.beginPath(); g.moveTo(top[0].x, top[0].y + 2); g.lineTo(top[3].x, top[3].y + 2); g.stroke(); }
  }
  if (t.k === 'strip') {
    g.strokeStyle = '#f2f2ea'; g.lineWidth = 2;
    const a = isoW(gx + 0.5, gy, 0), b = isoW(gx + 0.5, gy + 1, 0);
    if (gy % 2 === 0) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo((a.x + b.x) / 2, (a.y + b.y) / 2); g.stroke(); }
  }
}

const isoW = (gx, gy, z = 0) => { const w = gridToWorld(gx, gy); return { x: w.x, y: w.y - z }; };

/** Árbol de dibujo animado (pino o frondoso). */
function drawTree(g, x, y, z, rng) {
  const p = isoW(x, y, z);
  g.fillStyle = 'rgba(20,40,10,0.3)';
  g.beginPath(); g.ellipse(p.x + 4, p.y + 2, 13, 6, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#6b4526'; g.fillRect(p.x - 2, p.y - 10, 4, 10);
  g.strokeStyle = PAL.outline; g.lineWidth = 1.5; g.strokeRect(p.x - 2, p.y - 10, 4, 10);
  if (rng() < 0.5) {
    for (let i = 0; i < 3; i++) {
      const w = 13 - i * 3, yy = p.y - 8 - i * 9;
      g.beginPath(); g.moveTo(p.x - w, yy); g.lineTo(p.x, yy - 14); g.lineTo(p.x + w, yy); g.closePath();
      g.fillStyle = shade(PAL.forest, i * 0.08); g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 2; g.stroke();
    }
  } else {
    for (const [dx, dy, r, k] of [[-6, -16, 8, -0.05], [6, -16, 8, -0.1], [0, -24, 10, 0.08]]) {
      g.beginPath(); g.arc(p.x + dx, p.y + dy, r, 0, Math.PI * 2);
      g.fillStyle = shade('#3f9443', k); g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 2; g.stroke();
    }
  }
}

function drawRock(g, x, y, z, rng) {
  const p = isoW(x, y, z), r = 6 + rng() * 6;
  g.beginPath(); g.ellipse(p.x, p.y - r * 0.4, r, r * 0.7, 0, 0, Math.PI * 2);
  g.fillStyle = PAL.rock; g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 2; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(p.x - r * 0.3, p.y - r * 0.7, r * 0.4, r * 0.25, 0, 0, Math.PI * 2); g.fill();
}

/** Charcos y manchas de tierra dentro de la base; valla perimetral al fondo. */
function drawGroundDetails(g, nz, rng, get, mode) {
  for (let i = 0; i < 18; i++) {
    const x = 1 + rng() * (N - 2), y = 1 + rng() * (N - 2), p = isoW(x, y);
    const puddle = rng() < 0.3;
    g.fillStyle = puddle ? 'rgba(80,140,190,0.45)' : mode === 'enemy' ? 'rgba(120,60,110,0.25)' : 'rgba(150,115,70,0.28)';
    g.beginPath(); g.ellipse(p.x, p.y, 10 + rng() * 22, 5 + rng() * 10, 0, 0, Math.PI * 2); g.fill();
    if (puddle) { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(p.x - 3, p.y - 1, 5, 2, 0, Math.PI, 0); g.stroke(); }
  }
  // Valla de alambre en los bordes del fondo
  const fence = (ax, ay, bx, by) => {
    const n = Math.round(Math.hypot(bx - ax, by - ay));
    for (let i = 0; i <= n; i++) {
      const p = isoW(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n);
      g.strokeStyle = PAL.outline; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, p.y - 16); g.stroke();
      g.strokeStyle = '#9aa4aa'; g.lineWidth = 1.5; g.stroke();
      if (i < n) {
        const q = isoW(ax + ((bx - ax) * (i + 1)) / n, ay + ((by - ay) * (i + 1)) / n);
        g.strokeStyle = 'rgba(160,170,175,0.75)'; g.lineWidth = 1;
        for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(p.x, p.y - 4 - k * 5); g.lineTo(q.x, q.y - 4 - k * 5); g.stroke(); }
      }
    }
  };
  fence(-0.3, -0.3, N + 0.3, -0.3);
  fence(-0.3, -0.3, -0.3, N + 0.3);
  // Bordillo bajo en los bordes delanteros (no tapa los edificios)
  g.strokeStyle = 'rgba(200,195,185,0.9)'; g.lineWidth = 3;
  g.beginPath(); const a = isoW(N + 0.1, -0.1), b = isoW(N + 0.1, N + 0.1), c = isoW(-0.1, N + 0.1);
  g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.stroke();
  void nz; void get;
}

/** Hangares y contenedores en el borde noreste (solo base propia). */
function drawProps(g, mode) {
  if (mode === 'enemy') return;
  g.save();
  const place = (gx, gy, fn) => { const w = gridToWorld(gx, gy); g.save(); g.translate(w.x, w.y); fn(); g.restore(); };
  place(6, -5, () => { box(g, 0, 0, 3.2, 2.4, 0, 3, PAL.concrete, 'concrete', 201); quonset(g, 0.1, 0.2, 3.1, 2.2, 3, PAL.olive); });
  place(12, -5, () => { box(g, 0, 0, 3.2, 2.4, 0, 3, PAL.concrete, 'concrete', 202); quonset(g, 0.1, 0.2, 3.1, 2.2, 3, PAL.metal); });
  place(19, -3, () => {
    const colors = [PAL.orange, PAL.blue, PAL.red, PAL.olive];
    for (let i = 0; i < 4; i++) box(g, (i % 2) * 1.1, 0, (i % 2) * 1.1 + 1, 0.6, Math.floor(i / 2) * 18, Math.floor(i / 2) * 18 + 18, colors[i], 'metal', 210 + i);
  });
  place(N + 1.2, N - 6, () => {
    // Avioneta de transporte aparcada en la pista
    const c = isoP(0.5, 0.5, 4);
    g.fillStyle = 'rgba(20,30,10,0.3)'; g.beginPath(); g.ellipse(c.x + 6, c.y + 8, 30, 10, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(c.x, c.y, 26, 7, 0.46, 0, Math.PI * 2); g.fillStyle = '#7d8f55'; g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.ellipse(c.x - 2, c.y + 1, 7, 26, 0.46, 0, Math.PI * 2); g.fillStyle = '#6b7b48'; g.fill(); g.stroke();
  });
  g.restore();
}

/** Niebla en el borde exterior del mundo. */
function drawFog(g) {
  for (let gx = LO; gx < HI; gx++) {
    for (let gy = LO; gy < HI; gy++) {
      const d = Math.max(-gx, -gy, gx - N + 1, gy - N + 1, 0);
      const a = clamp((d - B + 4.5) / 4.5, 0, 1);
      if (a <= 0) continue;
      g.fillStyle = `rgba(190,215,228,${a * 0.9})`;
      const top = [isoW(gx, gy, 0), isoW(gx + 1, gy, 0), isoW(gx + 1, gy + 1, 0), isoW(gx, gy + 1, 0)];
      g.beginPath(); top.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.fill();
    }
  }
}

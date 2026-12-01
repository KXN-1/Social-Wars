// render/textures.js — Ruido procedural (value noise + fbm), caché de sprites y texturas de material.
import { PAL, OUTLINE_W } from './palette.js';
import { mulberry32 } from '../utils.js';

/** Resolución interna de los sprites (más alta = más nítido con zoom, más memoria). */
export const SPRITE_RES = 1.5;

/** Canvas fuera de pantalla (OffscreenCanvas si existe; si no, un <canvas>). */
export function makeCanvas(w, h) {
  w = Math.max(1, Math.ceil(w));
  h = Math.max(1, Math.ceil(h));
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** <canvas> del DOM (necesario para toDataURL en los iconos). */
export function makeDomCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

// ---------- Ruido ----------

/** Hash entero de una celda -> [0,1). */
function hashCell(x, y, seed) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Value noise 2D suavizado. Devuelve una función (x, y) -> [0,1]. */
export function valueNoise(seed) {
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = sm(x - xi), v = sm(y - yi);
    const a = hashCell(xi, yi, seed), b = hashCell(xi + 1, yi, seed);
    const c = hashCell(xi, yi + 1, seed), d = hashCell(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/** Ruido fractal (varias octavas). */
export function fbm(noise, x, y, octaves = 3) {
  let v = 0, amp = 0.5, f = 1, total = 0;
  for (let i = 0; i < octaves; i++) {
    v += noise(x * f, y * f) * amp;
    total += amp;
    amp *= 0.5;
    f *= 2;
  }
  return v / total;
}

// ---------- Caché de sprites ----------
const spriteCache = new Map();

/**
 * Devuelve un sprite cacheado. draw(g) dibuja con el origen en el punto de anclaje (ax, ay)
 * y puede devolver metadatos (luces, chimeneas...). Se dibuja UNA vez y se reutiliza.
 */
export function cachedSprite(key, w, h, ax, ay, draw) {
  let s = spriteCache.get(key);
  if (s) return s;
  const c = makeCanvas(w * SPRITE_RES, h * SPRITE_RES);
  const g = c.getContext('2d');
  g.scale(SPRITE_RES, SPRITE_RES);
  g.translate(ax, ay);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const meta = draw(g) || {};
  s = { img: c, w, h, ax, ay, meta };
  spriteCache.set(key, s);
  return s;
}

/** Dibuja un sprite con su anclaje en (wx, wy). */
export function drawSprite(ctx, s, wx, wy, alpha = 1) {
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(s.img, wx - s.ax, wy - s.ay, s.w, s.h);
  if (alpha !== 1) ctx.globalAlpha = 1;
}

export const spriteCount = () => spriteCache.size;

// ---------- Primitivas de dibujo con estilo ----------

/** Traza un polígono. */
export function pathPoly(g, pts) {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  g.closePath();
}

/** Rellena un polígono con contorno grueso. */
export function fillPoly(g, pts, fill, outline = true) {
  pathPoly(g, pts);
  g.fillStyle = fill;
  g.fill();
  if (outline) { g.strokeStyle = PAL.outline; g.lineWidth = OUTLINE_W; g.stroke(); }
}

/** Salpica puntos/trazos dentro de un polígono (textura de concreto, tierra, óxido...). */
export function speckle(g, pts, color, count, seed, size = 1.5) {
  const rng = mulberry32(seed);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  g.save();
  pathPoly(g, pts);
  g.clip();
  g.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = minX + rng() * (maxX - minX), y = minY + rng() * (maxY - minY);
    g.fillRect(x, y, size * (0.5 + rng()), size * (0.5 + rng() * 0.6));
  }
  g.restore();
}

/** Remaches a lo largo de un segmento. */
export function rivets(g, a, b, n, color = '#d9dfe3') {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.arc(x + 0.6, y + 0.6, 1.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = color;
    g.beginPath(); g.arc(x, y, 1.1, 0, Math.PI * 2); g.fill();
  }
}

/** Sombra proyectada suave (elipse) en el suelo. */
export function softShadow(g, x, y, rx, ry, alpha = 0.28) {
  g.save();
  g.fillStyle = `rgba(20,30,10,${alpha})`;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** Contorno grueso sobre la ruta actual. */
export function strokeOutline(g, w = OUTLINE_W) {
  g.strokeStyle = PAL.outline;
  g.lineWidth = w;
  g.stroke();
}

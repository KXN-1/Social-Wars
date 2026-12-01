// utils.js — Utilidades generales: matemáticas, eventos, formato, azar con semilla y tweens.
// Nota: los nombres exportados son únicos en todo el proyecto para poder generar js/bundle.js.

/** Limita un valor entre a y b. */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Interpolación lineal. */
export const lerp = (a, b, t) => a + (b - a) * t;

/** Distancia euclídea entre dos puntos. */
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// ---------- Bus de eventos muy simple ----------
const busListeners = {};

/** Suscribe una función a un evento. */
export function on(evt, fn) {
  (busListeners[evt] ||= []).push(fn);
}

/** Lanza un evento con datos opcionales. */
export function emit(evt, data) {
  (busListeners[evt] || []).forEach((fn) => fn(data));
}

// ---------- Formato ----------

/** Formatea números grandes: 12500 -> 12.5k */
export function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
  return n.toLocaleString('es-ES');
}

/** Formatea segundos como "1h 5m", "3m 20s" o "12s". */
export function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s}s`;
  return `${s}s`;
}

// ---------- Azar reproducible ----------

/** Generador pseudoaleatorio con semilla (mulberry32). Devuelve una función () => [0,1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Entero aleatorio entre a y b (incluidos) usando un rng. */
export const randInt = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

/** Elemento aleatorio de un array usando un rng. */
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

// ---------- Tweens (animaciones suaves) ----------
const activeTweens = [];

export const Ease = {
  linear: (t) => t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

/** Anima las propiedades numéricas de obj hacia "to" en ms milisegundos. */
export function tween(obj, to, ms, ease = Ease.outCubic, done = null) {
  const from = {};
  for (const k in to) from[k] = obj[k];
  activeTweens.push({ obj, from, to, ms, t: 0, ease, done });
}

/** Avanza todos los tweens activos (se llama una vez por frame). */
export function updateTweens(dtMs) {
  for (let i = activeTweens.length - 1; i >= 0; i--) {
    const tw = activeTweens[i];
    tw.t += dtMs;
    const p = Math.min(1, tw.t / tw.ms);
    const e = tw.ease(p);
    for (const k in tw.to) tw.obj[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
    if (p >= 1) {
      activeTweens.splice(i, 1);
      if (tw.done) tw.done();
    }
  }
}

// ---------- DOM ----------

/** Atajo de querySelector. */
export const qs = (sel) => document.querySelector(sel);

/** Crea un elemento con clase y HTML opcional. */
export function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

/** Aclara (amt>0) u oscurece (amt<0) un color hexadecimal #rrggbb. */
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => clamp(Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt)), 0, 255);
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `rgb(${r},${g},${b})`;
}

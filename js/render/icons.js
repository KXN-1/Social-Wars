// render/icons.js — Iconos de interfaz dibujados por código (sin emojis) y retratos de edificios, tropas y personajes.
// Se generan una vez como imágenes (dataURL) para usarlas en el HUD y los menús.
import { PAL, OUTLINE_W } from './palette.js';
import { makeDomCanvas } from './textures.js';
import { getBuildingSprite } from './buildingsArt.js';
import { drawUnitRig } from './unitsArt.js';
import { BUILDINGS } from '../data.js';

const cache = new Map();
const O = PAL.outline;

function ol(g, w = 3) { g.strokeStyle = O; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function circle(g, x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = c; g.fill(); ol(g); }
function rrect(g, x, y, w, h, r, c) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fillStyle = c; g.fill(); ol(g); }
function poly(g, pts, c) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); ol(g); }
function star(g, cx, cy, r, c) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  poly(g, pts, c);
}

/** Dibujos de 64×64. */
const DRAW = {
  money(g) { for (let i = 2; i >= 0; i--) { rrect(g, 8 + i * 3, 18 + i * 7, 46, 24, 4, i ? '#4ea43a' : '#6fd04f'); } circle(g, 33, 30, 7, '#3d8a2c'); g.fillStyle = '#c9f5a8'; g.fillRect(29, 28, 8, 4); rrect(g, 28, 18, 8, 24, 2, '#e9e2c5'); },
  rations(g) { rrect(g, 14, 16, 36, 38, 6, '#c98a3e'); rrect(g, 14, 12, 36, 10, 4, '#a96f2c'); rrect(g, 20, 28, 24, 14, 3, '#f3e2b5'); g.fillStyle = O; g.fillRect(24, 33, 16, 3); },
  metal(g) { poly(g, [[8, 44], [22, 30], [50, 30], [36, 44]], '#b6c6d1'); poly(g, [[8, 44], [36, 44], [36, 52], [8, 52]], '#8ea2ad'); poly(g, [[36, 44], [50, 30], [50, 38], [36, 52]], '#66767f'); poly(g, [[16, 30], [28, 18], [54, 18], [42, 30]], '#cdd9e0'); poly(g, [[42, 30], [54, 18], [54, 25], [42, 37]], '#7a8b94'); },
  credits(g) { const p = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; p.push([32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24]); } poly(g, p, PAL.credits || '#38c4f0'); circle(g, 32, 32, 11, '#9be8ff'); g.fillStyle = O; g.fillRect(29, 24, 6, 16); },
  xp(g) { star(g, 32, 33, 24, PAL.yellow); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(26, 26, 5, 0, Math.PI * 2); g.fill(); },
  trophy(g) { poly(g, [[20, 6], [32, 26], [44, 6]], PAL.red); poly(g, [[24, 6], [32, 20], [40, 6]], PAL.blue); circle(g, 32, 40, 16, PAL.yellow); star(g, 32, 40, 9, '#fff3a0'); },
  army(g) { g.beginPath(); g.ellipse(32, 36, 26, 20, 0, Math.PI, 0); g.closePath(); g.fillStyle = PAL.camo; g.fill(); ol(g); rrect(g, 4, 34, 56, 8, 4, '#3f5622'); g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(24, 24, 8, 4, -0.4, 0, Math.PI * 2); g.fill(); },
  build(g) { g.save(); g.translate(32, 32); g.rotate(-0.8); rrect(g, -4, -6, 8, 34, 3, '#8a5a30'); rrect(g, -14, -24, 28, 14, 3, PAL.metal); g.restore(); g.save(); g.translate(32, 32); g.rotate(0.8); rrect(g, -3, -26, 6, 50, 3, PAL.metalDark); circle(g, 0, -22, 7, PAL.metal); g.restore(); },
  attack(g) { circle(g, 32, 32, 24, '#e04a36'); circle(g, 32, 32, 15, PAL.white); circle(g, 32, 32, 7, '#e04a36'); g.strokeStyle = O; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 2); g.lineTo(32, 18); g.moveTo(32, 46); g.lineTo(32, 62); g.moveTo(2, 32); g.lineTo(18, 32); g.moveTo(46, 32); g.lineTo(62, 32); g.stroke(); },
  missions(g) { rrect(g, 12, 10, 40, 48, 4, '#e9dcb4'); rrect(g, 22, 4, 20, 10, 3, PAL.metalDark); for (let i = 0; i < 3; i++) { g.fillStyle = O; g.fillRect(28, 24 + i * 10, 18, 3); g.strokeStyle = PAL.olive; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 25 + i * 10); g.lineTo(20, 28 + i * 10); g.lineTo(25, 21 + i * 10); g.stroke(); } },
  settings(g) { const p = []; for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, r = i % 2 ? 22 : 28; p.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r]); } poly(g, p, PAL.metal); circle(g, 32, 32, 9, PAL.metalDark); },
  timer(g) { circle(g, 32, 36, 22, PAL.white); rrect(g, 27, 6, 10, 8, 2, PAL.metalDark); g.strokeStyle = O; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 36); g.lineTo(32, 22); g.moveTo(32, 36); g.lineTo(42, 40); g.stroke(); },
  lock(g) { g.beginPath(); g.arc(32, 26, 12, Math.PI, 0); g.strokeStyle = O; g.lineWidth = 9; g.stroke(); g.strokeStyle = PAL.metal; g.lineWidth = 5; g.stroke(); rrect(g, 14, 26, 36, 28, 5, PAL.yellow); circle(g, 32, 38, 4, O); },
  bolt(g) { poly(g, [[36, 4], [14, 36], [30, 36], [24, 60], [50, 26], [34, 26]], PAL.yellow); },
  up(g) { poly(g, [[32, 6], [56, 30], [42, 30], [42, 56], [22, 56], [22, 30], [8, 30]], '#6fd04f'); },
  move(g) { const arm = (r) => { g.save(); g.translate(32, 32); g.rotate(r); poly(g, [[0, -28], [10, -16], [4, -16], [4, -4], [-4, -4], [-4, -16], [-10, -16]], PAL.white); g.restore(); }; [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach(arm); },
  info(g) { circle(g, 32, 32, 26, PAL.blue); g.fillStyle = PAL.white; g.fillRect(28, 28, 8, 20); g.beginPath(); g.arc(32, 19, 5, 0, Math.PI * 2); g.fill(); },
  sell(g) { circle(g, 32, 36, 20, PAL.yellow); g.fillStyle = O; g.fillRect(29, 26, 6, 20); poly(g, [[44, 4], [58, 18], [50, 18], [50, 28], [38, 28], [38, 18], [30, 18]], '#6fd04f'); },
  close(g) { circle(g, 32, 32, 26, PAL.red); g.strokeStyle = PAL.white; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(22, 22); g.lineTo(42, 42); g.moveTo(42, 22); g.lineTo(22, 42); g.stroke(); },
  check(g) { circle(g, 32, 32, 26, '#4caf50'); g.strokeStyle = PAL.white; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 33); g.lineTo(29, 42); g.lineTo(45, 23); g.stroke(); },
  sound(g) { poly(g, [[8, 24], [20, 24], [34, 10], [34, 54], [20, 40], [8, 40]], PAL.metal); g.strokeStyle = O; g.lineWidth = 4; g.beginPath(); g.arc(36, 32, 12, -0.8, 0.8); g.moveTo(44, 18); g.arc(36, 32, 20, -0.8, 0.8); g.stroke(); },
  save(g) { rrect(g, 10, 10, 44, 44, 5, PAL.blue); rrect(g, 18, 10, 26, 16, 2, PAL.white); rrect(g, 18, 34, 28, 20, 2, '#d8e2ea'); },
  load(g) { rrect(g, 6, 20, 52, 34, 5, '#e3b04b'); rrect(g, 6, 14, 22, 12, 4, '#c9952e'); poly(g, [[32, 26], [44, 38], [36, 38], [36, 48], [28, 48], [28, 38], [20, 38]], PAL.white); },
  reset(g) { g.beginPath(); g.arc(32, 32, 20, -0.4, Math.PI * 1.6); g.strokeStyle = O; g.lineWidth = 11; g.stroke(); g.strokeStyle = PAL.red; g.lineWidth = 6; g.stroke(); poly(g, [[48, 6], [54, 26], [36, 22]], PAL.red); },
  airstrike(g) { poly(g, [[6, 30], [44, 26], [58, 32], [44, 38]], PAL.olive); poly(g, [[22, 30], [34, 10], [40, 10], [34, 30]], '#5a7330'); poly(g, [[22, 34], [34, 54], [40, 54], [34, 34]], '#5a7330'); circle(g, 50, 32, 4, PAL.glass); },
  alien(g) { g.beginPath(); g.ellipse(32, 30, 22, 26, 0, 0, Math.PI * 2); g.fillStyle = PAL.flesh; g.fill(); ol(g); for (const x of [22, 42]) { g.beginPath(); g.ellipse(x, 30, 7, 10, x < 32 ? 0.4 : -0.4, 0, Math.PI * 2); g.fillStyle = O; g.fill(); } g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(22, 28, 2.5, 0, Math.PI * 2); g.arc(42, 28, 2.5, 0, Math.PI * 2); g.fill(); },
  siren(g) { rrect(g, 12, 46, 40, 10, 3, PAL.metalDark); g.beginPath(); g.moveTo(16, 46); g.lineTo(16, 28); g.arc(32, 28, 16, Math.PI, 0); g.lineTo(48, 46); g.closePath(); g.fillStyle = PAL.red; g.fill(); ol(g); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(22, 24, 5, 16); },
};

/** dataURL de un icono por nombre. */
export function iconURL(name) {
  if (cache.has(name)) return cache.get(name);
  const c = makeDomCanvas(64, 64), g = c.getContext('2d');
  (DRAW[name] || DRAW.info)(g);
  const url = c.toDataURL();
  cache.set(name, url);
  return url;
}

/** <img> HTML de un icono. */
export const ic = (name, size = 18, cls = '') => `<img class="ic ${cls}" src="${iconURL(name)}" width="${size}" height="${size}" alt="">`;

/** Canvas de un icono (para dibujarlo en el mundo, p. ej. burbujas de recoger). */
const canvasCache = new Map();
export function iconCanvas(name) {
  if (!canvasCache.has(name)) {
    const c = makeDomCanvas(64, 64);
    (DRAW[name] || DRAW.info)(c.getContext('2d'));
    canvasCache.set(name, c);
  }
  return canvasCache.get(name);
}

/** Retrato de un edificio (su sprite real reducido). */
export function buildingPortrait(type, level = 1, faction = 'ally') {
  const key = `b|${type}|${level}|${faction}`;
  if (cache.has(key)) return cache.get(key);
  const s = getBuildingSprite(type, level, faction);
  const c = makeDomCanvas(96, 96), g = c.getContext('2d');
  const k = Math.min(90 / s.w, 90 / s.h) * 1.15;
  const top = s.ay + s.meta.top - 10;
  const usedH = s.h - Math.max(0, top);
  const kk = Math.min(k, 92 / usedH);
  g.drawImage(s.img, 0, Math.max(0, top) * (s.img.height / s.h), s.img.width, usedH * (s.img.height / s.h), (96 - s.w * kk) / 2, 96 - usedH * kk - 2, s.w * kk, usedH * kk);
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

/** Retrato de una tropa o invasor (pose de reposo). */
export function unitPortrait(type) {
  const key = `u|${type}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeDomCanvas(80, 80), g = c.getContext('2d');
  const big = { titan: 0.9, brutus: 1.5, tank: 1.7 }[type] || 2;
  g.translate(40, type === 'drone' || type === 'zangano' ? 56 : 72);
  g.scale(big, big);
  g.lineJoin = 'round';
  drawUnitRig(g, { type, id: 1, atkT: 9, moving: false, walkPhase: 0 });
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

/** Retratos de los personajes de los diálogos. */
export function characterPortrait(who) {
  const key = `c|${who}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeDomCanvas(120, 120), g = c.getContext('2d');
  g.lineJoin = 'round';
  rrect(g, 4, 4, 112, 112, 14, who === 'titan' ? '#3a2340' : '#6b7f4a');
  if (who === 'titan') {
    rrect(g, 28, 30, 64, 66, 12, '#4b4f58');
    rrect(g, 36, 50, 48, 12, 4, '#2c2c31');
    g.fillStyle = '#ff2d2d'; g.fillRect(40, 53, 40, 6);
    rrect(g, 20, 44, 10, 24, 3, PAL.red); rrect(g, 90, 44, 10, 24, 3, PAL.red);
    g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 2;
    for (let y = 12; y < 112; y += 6) { g.beginPath(); g.moveTo(6, y); g.lineTo(114, y); g.stroke(); }
  } else {
    const skin = who === 'brava' ? '#e2a77a' : '#f2c79e';
    rrect(g, 30, 86, 60, 34, 14, who === 'brava' ? '#3f5622' : PAL.olive);
    g.beginPath(); g.ellipse(60, 62, 30, 32, 0, 0, Math.PI * 2); g.fillStyle = skin; g.fill(); ol(g, 3);
    if (who === 'brava') {
      g.beginPath(); g.ellipse(60, 34, 36, 12, 0, 0, Math.PI * 2); g.fillStyle = '#2f4a1c'; g.fill(); ol(g, 3);
      rrect(g, 34, 22, 52, 16, 6, '#3f5a24'); star(g, 60, 30, 7, PAL.yellow);
      g.fillStyle = O; g.fillRect(44, 58, 10, 4); g.fillRect(66, 58, 10, 4);
      g.strokeStyle = O; g.lineWidth = 3; g.beginPath(); g.moveTo(50, 80); g.lineTo(70, 78); g.stroke();
      g.strokeStyle = O; g.lineWidth = 3; g.beginPath(); g.moveTo(42, 52); g.lineTo(54, 55); g.moveTo(78, 52); g.lineTo(66, 55); g.stroke();
    } else {
      g.beginPath(); g.ellipse(60, 40, 34, 22, 0, Math.PI, 0); g.closePath(); g.fillStyle = PAL.camo; g.fill(); ol(g, 3);
      circle(g, 48, 62, 6, PAL.white); circle(g, 72, 62, 6, PAL.white);
      g.fillStyle = O; g.beginPath(); g.arc(49, 63, 2.5, 0, Math.PI * 2); g.arc(73, 63, 2.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(60, 80, 9, 0.1, Math.PI - 0.1); g.strokeStyle = O; g.lineWidth = 3; g.stroke();
      circle(g, 60, 72, 5, '#e89a7a');
    }
  }
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

/** Nombre de icono de cada recurso. */
export const RES_ICON = { money: 'money', rations: 'rations', metal: 'metal', credits: 'credits' };

/** HTML de un coste con iconos. */
export function costIcons(cost, have) {
  return Object.entries(cost).map(([r, v]) => `<span class="cost ${have && (have[r] || 0) < v ? 'lack' : ''}">${ic(RES_ICON[r], 15)}${v.toLocaleString('es-ES')}</span>`).join(' ');
}

void BUILDINGS; void OUTLINE_W;

// render/buildingsArt.js — Arte de cada edificio por tipo, nivel (1 prefabricado … 5 fortaleza tecnológica) y facción.
// Cada combinación se dibuja una vez en caché. Las partes animadas (cañones, radar) se dibujan por frame.
import { BUILDINGS } from '../data.js';
import { PAL, FACTIONS, OUTLINE_W } from './palette.js';
import { cachedSprite, fillPoly, softShadow, strokeOutline } from './textures.js';
import {
  isoP, box, cylinder, tentPrism, quonset, windowLeft, windowRight, sandbagLine, antennaMast, flagOn,
  starShape, solarPanel, crate, hazardStripes, pipe, alienGrowth,
} from './shapes.js';
import { shade, mulberry32 } from '../utils.js';

const PAD = 14;

/** Sprite cacheado de un edificio. stage: 'normal' | 'build'. Devuelve { img, w, h, ax, ay, meta }. */
export function getBuildingSprite(type, level, faction = 'ally', stage = 'normal', variant = 0) {
  const d = BUILDINGS[type], s = d.size, L = Math.max(1, level);
  const top = Math.round((d.height || 20) * (1 + 0.12 * (L - 1)) + 80);
  const w = s * 64 + PAD * 2, h = top + s * 32 + PAD;
  const key = `${type}|${L}|${faction}|${stage}|${variant}`;
  return cachedSprite(key, w, h, s * 32 + PAD, top, (g) => {
    const meta = { lights: [], smoke: [], top: -(d.height || 20) };
    softShadow(g, isoP(s / 2, s / 2).x + 6, isoP(s / 2, s / 2).y + 4, s * 30, s * 15, 0.25);
    if (stage === 'build') drawScaffold(g, s, d);
    else (ART[type] || drawGeneric)(g, { s, L, F: FACTIONS[faction], faction, d, meta, variant, H: (d.height || 20) * (1 + 0.12 * (L - 1)) });
    if (faction === 'enemy' && stage !== 'build' && !d.decor && type !== 'barrier') alienGrowth(g, s * 0.25, s * 0.25, 4, s * 7 + L);
    return meta;
  });
}

/** Detalles comunes según el nivel: sacos (2+), antena (2+), luces (3+), paneles y bandera (4+), baliza dorada (5). */
function levelDetails(g, o, roofZ, opts = {}) {
  const { s, L, meta } = o;
  if (L >= 4 && !opts.noSolar) solarPanel(g, s * 0.2, s * 0.2, s * 0.45, s * 0.45, roofZ);
  if (L >= 2 && !opts.noAntenna) meta.lights.push({ ...antennaMast(g, s * 0.78, s * 0.22, roofZ, 18 + L * 4), color: PAL.red, blink: true });
  if (L >= 4) flagOn(g, s * 0.3, s * 0.75, roofZ, 22, o.faction === 'enemy' ? PAL.enemy : PAL.olive);
  if (L >= 5) {
    const p = isoP(s * 0.5, s * 0.5, roofZ + 4);
    g.fillStyle = PAL.yellow; g.beginPath(); g.arc(p.x, p.y - 4, 4, 0, Math.PI * 2); g.fill(); strokeOutline(g, 1.5);
    meta.lights.push({ x: p.x, y: p.y - 4, color: '#ffd54a', blink: true });
  }
}

/** Sacos de arena delanteros a partir del nivel 2. */
function frontSandbags(g, o) {
  if (o.L < 2) return;
  const s = o.s;
  sandbagLine(g, 0.05, s - 0.05, s * 0.45, s - 0.05, o.L >= 3 ? 2 : 1);
  sandbagLine(g, s - 0.05, s - 0.05, s - 0.05, s * 0.55, o.L >= 3 ? 2 : 1);
}

// ================= TIPOS =================

const ART = {
  hq(g, o) {
    const { s, L, F, meta, H } = o;
    box(g, 0.1, 0.1, s - 0.1, s - 0.1, 0, 6, PAL.concrete, 'concrete', 11);
    const z1 = H * 0.62;
    const f = box(g, 0.3, 0.3, s - 0.3, s - 0.3, 6, z1, L >= 3 ? F.wall : shade(F.wall, 0.08), L >= 3 ? 'metal' : 'concrete', 12);
    for (let i = 0; i < 3; i++) meta.lights.push({ ...windowLeft(g, 0.55 + i * 0.7, 0.95 + i * 0.7, s - 0.3, 14, 26, F.glass), color: F.light });
    meta.lights.push({ ...windowRight(g, s - 0.3, 0.7, 1.2, 14, 26, F.glass), color: F.light });
    starShape(g, isoP(1.5, s - 0.3, z1 - 8).x, isoP(1.5, s - 0.3, z1 - 8).y, 6, F.accent === PAL.red ? PAL.red : PAL.yellow);
    const c = box(g, 0.8, 0.8, s - 0.8, s - 0.8, z1, H, F.accent === PAL.red ? PAL.enemy : '#e9eef2', 'concrete', 13);
    g.fillStyle = F.accent;
    fillPoly(g, [isoP(0.8, s - 0.8, H - 6), isoP(s - 0.8, s - 0.8, H - 6), isoP(s - 0.8, s - 0.8, H - 2), isoP(0.8, s - 0.8, H - 2)], F.accent, false);
    if (L >= 3) cylinder(g, 1.5, 1.5, 0.28, H, H + 10, PAL.metal, 1);
    if (L >= 3) radarDishStatic(g, isoP(1.5, 1.5, H + 10), 10);
    levelDetails(g, o, H, { noSolar: false });
    if (L >= 5) box(g, 2.0, 0.4, 2.5, 0.9, H, H + 26, PAL.metalDark, 'metal', 14);
    frontSandbags(g, o);
    meta.top = -H - 20;
    void c; void f;
  },

  hydro(g, o) {
    const { s, L, meta } = o;
    box(g, 0.15, 0.15, s - 0.15, s - 0.15, 0, 8, PAL.concrete, 'concrete', 21);
    const top = [isoP(0.2, 0.2, 8), isoP(s - 0.2, 0.2, 8), isoP(s - 0.2, s - 0.2, 8), isoP(0.2, s - 0.2, 8)];
    fillPoly(g, top, '#6b4a2c', false);
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 5; i++) {
        const p = isoP(0.35 + i * 0.32, 0.35 + r * 0.36, 10);
        g.fillStyle = r % 2 ? PAL.grass : PAL.grassDark;
        g.beginPath(); g.arc(p.x, p.y, 4, 0, Math.PI * 2); g.fill(); strokeOutline(g, 1);
      }
    }
    g.globalAlpha = 0.55;
    const gl = tentPrism(g, 0.2, 0.2, s - 0.2, s - 0.2, 8, o.H, '#bfeaf7', 'plain');
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.2;
    for (let i = 1; i < 4; i++) {
      const a = isoP(0.2 + i * 0.4, s / 2, o.H), b = isoP(0.2 + i * 0.4, s - 0.2, 8);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    pathPolyOutline(g, gl.front); pathPolyOutline(g, gl.end);
    if (L >= 2) cylinder(g, s - 0.35, 0.4, 0.22, 0, 26, PAL.blue, 2);
    if (L >= 3) meta.lights.push({ ...isoP(s / 2, s / 2, o.H * 0.6), color: '#ff7ad9' });
    levelDetails(g, o, 8, { noSolar: true });
  },

  supply(g, o) {
    const { s, L, F, meta, H } = o;
    const f = box(g, 0.2, 0.2, s - 0.2, s - 0.6, 0, H, L >= 3 ? PAL.metal : PAL.olive, L >= 3 ? 'metal' : 'plain', 31);
    const door = [isoP(0.45, s - 0.6, 0), isoP(1.15, s - 0.6, 0), isoP(1.15, s - 0.6, H * 0.6), isoP(0.45, s - 0.6, H * 0.6)];
    fillPoly(g, door, '#8c8f93');
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
    for (let z = 3; z < H * 0.6; z += 3) { const a = isoP(0.45, s - 0.6, z), b = isoP(1.15, s - 0.6, z); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
    meta.lights.push({ ...windowRight(g, s - 0.2, 0.4, 0.9, H * 0.45, H * 0.8, F.glass), color: F.light });
    crate(g, 1.3, s - 0.55, 0, 0.35, '#a87b45');
    crate(g, 0.8, s - 0.5, 0, 0.3, '#5f8f3a');
    if (L >= 2) crate(g, 1.35, s - 0.5, 10.5, 0.28, '#a87b45');
    if (L >= 3) crate(g, 0.3, s - 0.5, 0, 0.3, '#4f6b2c');
    levelDetails(g, o, H);
    void f;
  },

  foundry(g, o) {
    const { s, L, meta, H } = o;
    box(g, 0.15, 0.15, s - 0.15, s - 0.15, 0, H * 0.7, '#6a6f75', 'metal', 41);
    const mouth = [isoP(0.55, s - 0.15, 4), isoP(1.15, s - 0.15, 4), isoP(1.15, s - 0.15, 16), isoP(0.55, s - 0.15, 16)];
    fillPoly(g, mouth, PAL.orange);
    fillPoly(g, [isoP(0.65, s - 0.15, 6), isoP(1.05, s - 0.15, 6), isoP(1.05, s - 0.15, 12), isoP(0.65, s - 0.15, 12)], PAL.yellow, false);
    meta.lights.push({ ...isoP(0.85, s - 0.15, 10), color: '#ff9a3a', always: true });
    const chims = L >= 3 ? [[0.5, 0.5], [1.3, 0.5]] : [[0.6, 0.6]];
    for (const [x, y] of chims) {
      cylinder(g, x, y, 0.16, H * 0.7, H + 14, '#4d4f54', 2);
      meta.smoke.push({ gx: x, gy: y, z: H + 16 });
    }
    pipe(g, isoP(s - 0.15, 0.6, H * 0.4), isoP(s - 0.15, 1.4, H * 0.4), PAL.orange);
    for (let i = 0; i < 2 + L; i++) {
      const p = isoP(s - 0.05 + (i % 2) * 0.01, 0.3 + i * 0.25, 2);
      fillPoly(g, [{ x: p.x - 6, y: p.y }, { x: p.x + 2, y: p.y - 4 }, { x: p.x + 8, y: p.y - 1 }, { x: p.x, y: p.y + 3 }], '#c9d3da');
    }
    levelDetails(g, o, H * 0.7, { noSolar: true });
  },

  depot(g, o) {
    const { s, L, H } = o;
    box(g, 0.1, 0.1, s - 0.1, s - 0.1, 0, 5, PAL.concrete, 'concrete', 51);
    const silos = L >= 3 ? [[0.55, 0.55], [1.45, 0.55], [1.0, 1.4]] : [[0.6, 0.7], [1.4, 1.3]];
    for (const [x, y] of silos) cylinder(g, x, y, 0.36, 5, H, L >= 4 ? PAL.metalDark : PAL.metal, 3);
    levelDetails(g, o, H, { noSolar: true, noAntenna: true });
    frontSandbags(g, o);
  },

  training(g, o) {
    const { s, L, meta } = o;
    box(g, 0.05, 0.05, s - 0.05, s - 0.05, 0, 3, PAL.dirt, 'concrete', 61);
    for (let i = 0; i < 4; i++) {
      const p = isoP(1.2 + i * 0.28, 2.2, 3);
      g.fillStyle = PAL.black; g.beginPath(); g.ellipse(p.x, p.y, 7, 4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = PAL.dirt; g.beginPath(); g.ellipse(p.x, p.y, 3, 1.6, 0, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 3; i++) box(g, 1.8 + i * 0.35, 1.0, 1.85 + i * 0.35, 1.7, 3, 13, '#9a6a3b', 'wood', 62 + i);
    box(g, 2.3, 2.2, 2.8, 2.35, 3, 24, '#9a6a3b', 'wood', 65);
    const t = isoP(0.6, 2.5, 18);
    g.strokeStyle = PAL.outline; g.lineWidth = 3; g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x, t.y + 16); g.stroke();
    for (const [r, c] of [[8, PAL.white], [5.5, PAL.red], [3, PAL.white]]) { g.fillStyle = c; g.beginPath(); g.arc(t.x, t.y, r, 0, Math.PI * 2); g.fill(); strokeOutline(g, 1.2); }
    tentPrism(g, 0.2, 0.2, 1.4, 1.2, 3, 26 + L * 3, PAL.camo, 'camo', 66);
    meta.lights.push({ ...isoP(1.4, 0.7, 10), color: '#ffe58a' });
    flagOn(g, 2.6, 0.4, 3, 34, o.faction === 'enemy' ? PAL.enemy : PAL.olive);
    if (L >= 2) sandbagLine(g, 0.05, s - 0.05, 1.0, s - 0.05, 1);
    if (L >= 3) solarPanel(g, 0.3, 0.3, 0.9, 0.7, 3);
  },

  robotworks(g, o) {
    const { s, L, meta } = o;
    box(g, 0.05, 0.05, s - 0.05, s - 0.05, 0, 4, PAL.concrete, 'concrete', 71);
    const q = quonset(g, 0.2, 0.4, s - 0.3, s - 0.4, 4, L >= 3 ? PAL.metal : PAL.olive);
    const door = [isoP(s - 0.3, 0.9, 4), isoP(s - 0.3, 2.1, 4), isoP(s - 0.3, 2.1, 30), isoP(s - 0.3, 0.9, 30)];
    hazardStripes(g, door);
    fillPoly(g, [isoP(s - 0.3, 1.05, 4), isoP(s - 0.3, 1.95, 4), isoP(s - 0.3, 1.95, 26), isoP(s - 0.3, 1.05, 26)], '#6d747a');
    meta.lights.push({ ...isoP(s - 0.3, 1.5, 34), color: PAL.orange, blink: true });
    if (L >= 2) { pipe(g, isoP(0.6, 0.6, q.hz + 4), isoP(0.6, 0.6, q.hz + 28), PAL.yellow); pipe(g, isoP(0.6, 0.6, q.hz + 28), isoP(1.6, 0.6, q.hz + 22), PAL.yellow); }
    if (L >= 4) solarPanel(g, 0.5, 1.3, 1.4, 1.9, q.hz + 6);
  },

  helipad(g, o) {
    const { s, L, meta } = o;
    box(g, 0.1, 0.1, s - 0.1, s - 0.1, 0, 6, PAL.asphalt, 'concrete', 81);
    const c = isoP(s / 2, s / 2, 6);
    g.strokeStyle = PAL.yellow; g.lineWidth = 3;
    g.beginPath(); g.ellipse(c.x, c.y, 58, 29, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = PAL.white; g.lineWidth = 5;
    const hp = (a, b) => { const p = isoP(s / 2 + a[0], s / 2 + a[1], 6), q = isoP(s / 2 + b[0], s / 2 + b[1], 6); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); };
    hp([-0.45, -0.3], [-0.45, 0.3]); hp([0.45, -0.3], [0.45, 0.3]); hp([-0.45, 0], [0.45, 0]);
    for (const [x, y] of [[0.3, 0.3], [s - 0.3, 0.3], [0.3, s - 0.3], [s - 0.3, s - 0.3]]) {
      const p = isoP(x, y, 8); g.fillStyle = PAL.yellow; g.beginPath(); g.arc(p.x, p.y, 3, 0, Math.PI * 2); g.fill(); strokeOutline(g, 1);
      meta.lights.push({ x: p.x, y: p.y, color: '#9cf06b', blink: true });
    }
    if (L >= 2) antennaMast(g, 0.2, s - 0.25, 6, 24);
    void L;
  },

  turret(g, o) {
    const { s, L } = o;
    if (L >= 3) box(g, 0.25, 0.25, s - 0.25, s - 0.25, 0, 16, L >= 5 ? '#e4e8ec' : PAL.concrete, 'concrete', 91);
    else cylinder(g, s / 2, s / 2, 0.6, 0, 12, '#bba26b', 0);
    sandbagLine(g, 0.1, s - 0.1, s - 0.1, s - 0.1, L >= 2 ? 2 : 1);
    sandbagLine(g, s - 0.1, s - 0.1, s - 0.1, 0.1, L >= 2 ? 2 : 1);
    o.meta.gunZ = L >= 3 ? 16 : 12;
    if (L >= 5) o.meta.lights.push({ ...isoP(s - 0.25, s - 0.25, 12), color: '#5ff3ff', blink: true });
  },

  barrier(g, o) {
    const { L } = o;
    const f = box(g, 0.08, 0.2, 0.92, 0.8, 0, 14, PAL.concrete, 'concrete', 101);
    const band = [isoP(0.08, 0.8, 5), isoP(0.92, 0.8, 5), isoP(0.92, 0.8, 9), isoP(0.08, 0.8, 9)];
    hazardStripes(g, band);
    sandbagLine(g, 0.15, 0.5, 0.85, 0.5, 1);
    if (L >= 3) {
      g.strokeStyle = '#9aa4aa'; g.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) { const p = isoP(0.15 + i * 0.13, 0.5, 26); g.beginPath(); g.ellipse(p.x, p.y, 4, 3, 0, 0, Math.PI * 2); g.stroke(); }
    }
    void f;
  },

  radar(g, o) {
    const { s, F, meta, H } = o;
    box(g, 0.2, 0.9, s - 0.2, s - 0.2, 0, H * 0.5, F.wall, 'concrete', 111);
    meta.lights.push({ ...windowLeft(g, 0.5, 1.1, s - 0.2, 6, 13, F.glass), color: F.light });
    box(g, 0.6, 0.3, 1.2, 0.9, 0, 10, PAL.metalDark, 'metal', 112);
    meta.dish = isoP(0.9, 0.6, 10 + H * 0.6);
    const m = isoP(0.9, 0.6, 10);
    g.strokeStyle = PAL.outline; g.lineWidth = 4; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x, meta.dish.y); g.stroke();
    levelDetails(g, o, H * 0.5, { noAntenna: true });
  },

  lab(g, o) {
    const { s, L, meta, H } = o;
    box(g, 0.2, 0.2, s - 0.2, s - 0.2, 0, H * 0.7, '#eef1f4', 'concrete', 121);
    meta.lights.push({ ...windowLeft(g, 0.4, 1.6, s - 0.2, 8, 18, '#7ff0e0'), color: '#5ff3d0' });
    const c = isoP(s / 2, s / 2, H * 0.7);
    g.beginPath(); g.ellipse(c.x, c.y, 26, 13, 0, Math.PI, 0); g.lineTo(c.x + 26, c.y);
    g.ellipse(c.x, c.y, 26, 13, 0, 0, Math.PI); g.closePath();
    g.beginPath(); g.ellipse(c.x, c.y, 26, 26 * 0.75, 0, Math.PI, 0); g.closePath();
    g.fillStyle = 'rgba(134,220,245,0.85)'; g.fill(); strokeOutline(g);
    for (let i = 0; i < 2 + L; i++) { const p = isoP(s - 0.2, 0.35 + i * 0.3, 6); g.fillStyle = '#5ff3d0'; g.fillRect(p.x - 1.5, p.y - 14, 3, 12); }
    meta.lights.push({ ...isoP(s - 0.2, 1, 10), color: '#5ff3d0', always: true });
    levelDetails(g, o, H * 0.7, { noSolar: true });
  },

  generator(g, o) {
    const { s, L, meta, H } = o;
    const f = box(g, 0.2, 0.2, s - 0.2, s - 0.6, 0, H * 0.6, PAL.metal, 'metal', 131);
    hazardStripes(g, [isoP(0.2, s - 0.6, 2), isoP(s - 0.2, s - 0.6, 2), isoP(s - 0.2, s - 0.6, 7), isoP(0.2, s - 0.6, 7)]);
    cylinder(g, 0.7, s - 0.35, 0.3, 0, H, '#c9cdd2', 2);
    meta.smoke.push({ gx: 0.7, gy: s - 0.35, z: H + 4, steam: true });
    const coil = isoP(1.5, 0.6, H * 0.6);
    g.strokeStyle = PAL.outline; g.lineWidth = 5; g.beginPath(); g.moveTo(coil.x, coil.y); g.lineTo(coil.x, coil.y - 18); g.stroke();
    g.strokeStyle = PAL.yellow; g.lineWidth = 3; g.stroke();
    g.fillStyle = PAL.yellow; g.beginPath(); g.arc(coil.x, coil.y - 20, 5, 0, Math.PI * 2); g.fill(); strokeOutline(g, 1.5);
    meta.lights.push({ x: coil.x, y: coil.y - 20, color: '#fff36a', blink: true, always: true });
    if (L >= 3) solarPanel(g, 1.0, 0.3, 1.6, 0.8, H * 0.6);
    void f;
  },

  sandbags(g) {
    sandbagLine(g, 0.15, 0.85, 0.85, 0.85, 2);
    sandbagLine(g, 0.85, 0.85, 0.85, 0.15, 2);
    sandbagLine(g, 0.3, 0.6, 0.7, 0.6, 1);
  },

  flag(g, o) { flagOn(g, 0.5, 0.5, 0, 40, o.faction === 'enemy' ? PAL.enemy : PAL.olive); },

  antenna(g, o) { o.meta.lights.push({ ...antennaMast(g, 0.5, 0.5, 0, 56), color: PAL.red, blink: true }); },

  tent(g) { tentPrism(g, 0.2, 0.25, 1.8, 1.75, 0, 24, PAL.camo, 'camo', 141); },

  container(g, o) {
    const colors = [PAL.orange, PAL.blue, PAL.red];
    box(g, 0.08, 0.2, 0.92, 0.8, 0, 22, colors[o.variant % 3], 'metal', 151 + o.variant);
  },

  jeep(g) {
    const c = '#5f7a33';
    box(g, 0.15, 0.3, 0.85, 0.7, 4, 13, c, 'plain', 161);
    box(g, 0.15, 0.3, 0.45, 0.7, 13, 20, shade(c, 0.1), 'plain', 162);
    fillPoly(g, [isoP(0.45, 0.32, 13), isoP(0.45, 0.68, 13), isoP(0.45, 0.68, 22), isoP(0.45, 0.32, 22)], PAL.glass);
    for (const [x, y] of [[0.25, 0.7], [0.75, 0.7], [0.75, 0.3]]) {
      const p = isoP(x, y, 4); g.fillStyle = PAL.black; g.beginPath(); g.ellipse(p.x, p.y, 5, 4, 0, 0, Math.PI * 2); g.fill(); strokeOutline(g, 1.5);
    }
  },
};

function drawGeneric(g, o) { box(g, 0.15, 0.15, o.s - 0.15, o.s - 0.15, 0, o.H, o.F.wall, 'concrete', 9); }

function pathPolyOutline(g, pts) {
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
  g.strokeStyle = PAL.outline; g.lineWidth = OUTLINE_W; g.stroke();
}

/** Plato de radar fijo (para el Cuartel General). */
function radarDishStatic(g, p, r) {
  g.beginPath(); g.ellipse(p.x, p.y - r * 0.6, r, r * 0.55, -0.4, 0, Math.PI * 2);
  g.fillStyle = '#e8ecef'; g.fill(); strokeOutline(g, 2);
}

/** Andamio de construcción con lona. */
function drawScaffold(g, s, d) {
  const h = Math.min(40, (d.height || 20) * 0.6);
  box(g, 0.2, 0.2, s - 0.2, s - 0.2, 0, h * 0.5, '#c9b28a', 'concrete', 171);
  g.strokeStyle = '#7d5a32'; g.lineWidth = 2.5;
  for (const [x, y] of [[0.1, s - 0.1], [s - 0.1, s - 0.1], [s - 0.1, 0.1], [0.1, 0.1]]) {
    const a = isoP(x, y, 0), b = isoP(x, y, h);
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  for (const z of [h * 0.5, h]) {
    g.beginPath();
    [[0.1, s - 0.1], [s - 0.1, s - 0.1], [s - 0.1, 0.1]].forEach(([x, y], i) => { const p = isoP(x, y, z); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); });
    g.stroke();
  }
  hazardStripes(g, [isoP(0.1, s - 0.1, 2), isoP(s - 0.1, s - 0.1, 2), isoP(s - 0.1, s - 0.1, 7), isoP(0.1, s - 0.1, 7)]);
}

/** Escombros de un edificio destruido (por tamaño). */
export function getRubbleSprite(size) {
  const w = size * 64 + PAD * 2, top = 30;
  return cachedSprite(`rubble|${size}`, w, top + size * 32 + PAD, size * 32 + PAD, top, (g) => {
    const rng = mulberry32(size * 97);
    const c = isoP(size / 2, size / 2);
    g.fillStyle = 'rgba(40,35,30,0.55)';
    g.beginPath(); g.ellipse(c.x, c.y, size * 28, size * 14, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 6 * size; i++) {
      const x = 0.2 + rng() * (size - 0.6), y = 0.2 + rng() * (size - 0.6), k = 0.12 + rng() * 0.18;
      box(g, x, y, x + k, y + k, 0, 4 + rng() * 8, rng() < 0.6 ? PAL.concrete : PAL.metalDark, 'plain', i);
    }
    g.strokeStyle = '#6b4b2f'; g.lineWidth = 2;
    for (let i = 0; i < 3 * size; i++) {
      const p = isoP(0.3 + rng() * (size - 0.6), 0.3 + rng() * (size - 0.6), 4);
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + (rng() - 0.5) * 18, p.y - 8 - rng() * 8); g.stroke();
    }
  });
}

// ================= PARTES ANIMADAS (por frame) =================

/** Cabeza de torreta orientada hacia angle (radianes en el plano de la cuadrícula). */
export function drawTurretGun(ctx, x, y, angle, kind, recoil = 0, faction = 'ally') {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const sx = (dx - dy) * 0.5, sy = (dx + dy) * 0.25;
  const len = Math.hypot(sx, sy) || 1, ux = sx / len, uy = sy / len;
  const body = faction === 'enemy' ? PAL.enemy : kind === 'laser' ? '#e4e8ec' : PAL.olive;
  ctx.lineCap = 'round';
  const barrel = (off, l, w, col) => {
    const bx = x + -uy * off - ux * recoil * 4, by = y - 8 + ux * off * 0.5 - uy * recoil * 4;
    ctx.strokeStyle = PAL.outline; ctx.lineWidth = w + 3;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + ux * l, by + uy * l); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  };
  if (kind === 'mg') { barrel(-3, 22, 3, PAL.black); barrel(3, 22, 3, PAL.black); }
  ctx.beginPath(); ctx.ellipse(x, y - 8, 12, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = PAL.outline; ctx.lineWidth = OUTLINE_W; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x - 3, y - 11, 5, 3, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
  if (kind === 'missile') {
    const px = x + ux * 6, py = y - 14 + uy * 6;
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = PAL.metalDark; ctx.fillRect(-8, -7, 20, 14); ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2; ctx.strokeRect(-8, -7, 20, 14);
    ctx.fillStyle = PAL.red;
    for (const oy of [-4, 2]) { ctx.beginPath(); ctx.arc(12, oy + 1, 2.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  } else if (kind === 'laser') {
    barrel(0, 18, 5, '#9fb4c2');
    const tx = x + ux * 18, ty = y - 8 + uy * 18;
    ctx.fillStyle = '#5ff3ff'; ctx.beginPath(); ctx.arc(tx, ty, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.outline; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

/** Plato de radar que gira (se simula la rotación estirando la elipse). */
export function drawRadarDish(ctx, x, y, t) {
  const c = Math.cos(t), w = 4 + Math.abs(c) * 16;
  ctx.beginPath(); ctx.ellipse(x, y, w, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = c > 0 ? '#eef1f3' : '#b8c0c6'; ctx.fill();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = OUTLINE_W; ctx.stroke();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + c * 10, y - 4); ctx.stroke();
  ctx.fillStyle = PAL.red; ctx.beginPath(); ctx.arc(x + c * 10, y - 4, 2, 0, Math.PI * 2); ctx.fill();
}

/** Grietas sobre un edificio dañado (más grietas cuanto menos vida). */
export function drawCracks(ctx, x, y, s, hpFrac, seed) {
  if (hpFrac > 0.66) return;
  const rng = mulberry32(seed);
  const n = hpFrac > 0.33 ? 3 : 6;
  ctx.strokeStyle = 'rgba(30,25,20,0.8)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < n; i++) {
    let px = x + (rng() - 0.5) * s * 40, py = y - 10 - rng() * 24;
    ctx.beginPath(); ctx.moveTo(px, py);
    for (let k = 0; k < 3; k++) { px += (rng() - 0.5) * 10; py += 4 + rng() * 5; ctx.lineTo(px, py); }
    ctx.stroke();
  }
}

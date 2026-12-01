// render/unitsArt.js — Tropas e invasores dibujados por piezas (piernas, torso, brazos, armas) y animados:
// idle (respira), walk (balanceo y pasos), attack (anticipación, disparo, retroceso), hurt (parpadeo blanco),
// spawn (rebote al aterrizar) y die (los orgánicos se desintegran; robots y ciborgs explotan desde combat.js).
import { PAL, OUTLINE_W } from './palette.js';
import { gridToWorld } from './isometric.js';
import { shade } from '../utils.js';

/** Escala visual de cada tipo. */
const SIZES = { soldier: 1, sniper: 1, tank: 1.25, drone: 1, brutus: 1.55, chispa: 0.75, lanzarrocas: 1.15, zangano: 0.95, elite: 1.1, titan: 2.9 };
/** Altura de vuelo (px) de las unidades aéreas. */
export const AIR_Z = { drone: 26, zangano: 30 };

let white = false; // true mientras la unidad parpadea por daño
const col = (c) => (white ? '#ffffff' : c);

function outl(ctx, w = OUTLINE_W) { ctx.strokeStyle = PAL.outline; ctx.lineWidth = w; ctx.stroke(); }

function blob(ctx, x, y, rx, ry, c, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = col(c); ctx.fill(); outl(ctx);
}

function rr(ctx, x, y, w, h, r, c) {
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
  ctx.fillStyle = col(c); ctx.fill(); outl(ctx);
}

function limb(ctx, x1, y1, x2, y2, w, c) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = w + 3;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = col(c); ctx.lineWidth = w; ctx.stroke();
}

function muzzle(ctx, x, y, s = 1) {
  ctx.fillStyle = '#fff6b0';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 3 * s : 8 * s; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.arc(x, y, 3 * s, 0, Math.PI * 2); ctx.fill();
}

/** Pose de ataque a partir del tiempo desde que empezó (anticipación 0.12 s, golpe, retroceso). */
function attackPose(u) {
  const t = u.atkT ?? 9;
  if (t < 0.12) return { lean: -3 * (t / 0.12), recoil: 0, flash: false };
  if (t < 0.45) { const k = 1 - (t - 0.12) / 0.33; return { lean: 3 * k, recoil: 3 * k, flash: t < 0.19 }; }
  return { lean: 0, recoil: 0, flash: false };
}

// ================= HUMANOIDES =================

/** Figura humanoide genérica. P define colores, cabeza, arma y extras. */
function humanoid(ctx, u, P) {
  const now = performance.now() / 1000;
  const walk = u.moving ? Math.sin(u.walkPhase || 0) : 0;
  const breath = Math.sin(now * 3 + (u.id || 0)) * 0.6;
  const bob = u.moving ? Math.abs(walk) * 2.2 : breath;
  const a = attackPose(u);
  const by = -bob;
  // Piernas (paso con peso)
  limb(ctx, -2, -10 + by, -2 - walk * 4, 0, 4, P.legs);
  limb(ctx, 3, -10 + by, 3 + walk * 4, 0, 4, shade(P.legs, -0.15));
  ctx.save(); ctx.translate(a.lean, 0);
  // Torso
  rr(ctx, -6, -21 + by, 12, 13, 4, P.body);
  if (P.belt) { ctx.fillStyle = col(P.belt); ctx.fillRect(-6, -11 + by, 12, 2.5); }
  if (P.backpack) rr(ctx, -9, -20 + by, 4, 9, 2, P.backpack);
  // Cabeza (grande, estilo caricatura)
  const hy = -27 + by;
  blob(ctx, 0.5, hy, P.headR || 6.5, (P.headR || 6.5) * 0.95, P.skin);
  if (P.head) P.head(ctx, hy, now);
  // Brazo y arma
  P.weapon(ctx, -14 + by, a);
  ctx.restore();
}

const HUMANS = {
  soldier: {
    legs: '#4a5a2a', body: PAL.olive, skin: '#f0c49a', belt: '#3b3020', backpack: '#5a6b34',
    head(ctx, hy) {
      ctx.beginPath(); ctx.ellipse(0.5, hy - 2, 7.5, 5.5, 0, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = col(PAL.camo); ctx.fill(); outl(ctx);
      ctx.fillStyle = PAL.outline; ctx.fillRect(2, hy, 1.6, 2.2);
    },
    weapon(ctx, y, a) {
      limb(ctx, 0, y - 2, 6, y + 1, 3.5, PAL.olive);
      limb(ctx, 2 - a.recoil, y, 15 - a.recoil, y - 1, 3, PAL.black);
      if (a.flash) muzzle(ctx, 17 - a.recoil, y - 1);
    },
  },
  sniper: {
    legs: '#5b4a30', body: '#7b6a3c', skin: '#e0b088', belt: '#3b3020',
    head(ctx, hy) {
      ctx.beginPath(); ctx.ellipse(0.5, hy - 3, 9, 3, 0, 0, Math.PI * 2); ctx.fillStyle = col('#8a7a4a'); ctx.fill(); outl(ctx);
      ctx.beginPath(); ctx.ellipse(0.5, hy - 5, 5.5, 3.5, 0, Math.PI, 0); ctx.fill(); outl(ctx);
      ctx.fillStyle = PAL.outline; ctx.fillRect(2.5, hy - 0.5, 1.6, 2);
    },
    weapon(ctx, y, a) {
      limb(ctx, 0, y - 2, 6, y, 3.5, '#7b6a3c');
      limb(ctx, -2 - a.recoil, y + 1, 22 - a.recoil, y - 2, 2.5, PAL.black);
      rr(ctx, 6 - a.recoil, y - 6, 7, 3, 1, PAL.metalDark);
      if (a.flash) muzzle(ctx, 24 - a.recoil, y - 2, 0.9);
    },
  },
  elite: {
    legs: '#4a3a5a', body: '#5d3a6e', skin: PAL.flesh, belt: PAL.metalDark, headR: 7,
    head(ctx, hy, now) {
      ctx.save(); ctx.beginPath(); ctx.ellipse(0.5, hy, 7, 6.6, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath();
      ctx.fillStyle = col(PAL.metal); ctx.fill(); outl(ctx); ctx.restore();
      ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(3.5, hy - 1, 2 + Math.sin(now * 8) * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.outline; ctx.fillRect(-3, hy - 1.5, 1.6, 2);
    },
    weapon(ctx, y, a) {
      limb(ctx, 0, y - 2, 6 + a.lean, y - 6 - a.lean * 2, 4, PAL.metal);
      blob(ctx, 7 + a.lean, y - 8 - a.lean * 2, 3, 3, '#3d4d2a');
    },
  },
};

// ================= MÁQUINAS Y MONSTRUOS =================

function brutus(ctx, u) {
  const now = performance.now() / 1000;
  const walk = u.moving ? Math.sin(u.walkPhase || 0) : 0;
  const a = attackPose(u);
  const bob = u.moving ? Math.abs(walk) * 3 : Math.sin(now * 2) * 1;
  limb(ctx, -6, -10, -7 - walk * 4, 0, 7, '#5d6b3a');
  limb(ctx, 6, -10, 7 + walk * 4, 0, 7, '#4f5c30');
  ctx.save(); ctx.translate(a.lean * 1.5, -bob);
  blob(ctx, 0, -22, 15, 14, '#7f8f45');
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(-12 + i * 6, -32 + Math.abs(i - 1.5) * 2); ctx.lineTo(-9 + i * 6, -42 + Math.abs(i - 1.5) * 3); ctx.lineTo(-6 + i * 6, -32);
    ctx.closePath(); ctx.fillStyle = col(PAL.rock); ctx.fill(); outl(ctx, 2);
  }
  blob(ctx, 8, -26, 8, 7, '#8fa04e');
  ctx.fillStyle = '#ffde3b'; ctx.beginPath(); ctx.arc(11, -28, 1.8, 0, Math.PI * 2); ctx.fill();
  for (const ox of [7, 13]) { ctx.beginPath(); ctx.moveTo(ox, -21); ctx.lineTo(ox + 1, -16); ctx.lineTo(ox + 2.5, -21); ctx.closePath(); ctx.fillStyle = col('#fffbe8'); ctx.fill(); outl(ctx, 1.2); }
  const sw = a.lean * 3;
  limb(ctx, 4, -24, 16 + sw, -12 + sw, 6, '#7f8f45');
  blob(ctx, 17 + sw, -11 + sw, 5, 5, '#6d7b3a');
  ctx.restore();
}

function chispa(ctx, u) {
  const now = performance.now() / 1000;
  const ph = (u.walkPhase || 0) * 1.6;
  const a = attackPose(u);
  for (let i = 0; i < 4; i++) {
    const side = i < 2 ? -1 : 1, k = Math.sin(ph + i * 1.7) * (u.moving ? 3 : 0.5);
    limb(ctx, side * 3, -9, side * 9 + k, -4, 2, PAL.metalDark);
    limb(ctx, side * 9 + k, -4, side * 10 + k, 0, 2, PAL.metalDark);
  }
  ctx.save(); ctx.translate(a.lean, 0);
  blob(ctx, 0, -11, 8, 6.5, PAL.metal);
  ctx.fillStyle = col('#ff2d2d'); ctx.beginPath(); ctx.arc(4, -12, 3.2, 0, Math.PI * 2); ctx.fill(); outl(ctx, 1.4);
  ctx.fillStyle = 'rgba(255,60,60,0.35)'; ctx.beginPath(); ctx.arc(4, -12, 6 + Math.sin(now * 10) * 1.2, 0, Math.PI * 2); ctx.fill();
  if (a.flash) { ctx.strokeStyle = '#ff4040'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(6, -12); ctx.lineTo(16, -8); ctx.stroke(); }
  ctx.restore();
}

function lanzarrocas(ctx, u) {
  const walk = u.moving ? Math.sin(u.walkPhase || 0) : 0;
  const a = attackPose(u);
  rr(ctx, -6 - walk * 2, -10, 5, 10, 2, PAL.metalDark);
  rr(ctx, 2 + walk * 2, -10, 5, 10, 2, shade(PAL.metalDark, -0.15));
  ctx.save(); ctx.translate(a.lean, -Math.abs(walk) * 1.5);
  rr(ctx, -9, -28, 18, 18, 4, '#7d4b6a');
  rr(ctx, -5, -33, 12, 7, 3, PAL.metal);
  ctx.fillStyle = '#5ff3ff'; ctx.fillRect(0, -31, 6, 2.5);
  rr(ctx, -12 - a.recoil, -38, 22, 7, 3, PAL.metalDark);
  ctx.fillStyle = '#b6ff5a'; ctx.beginPath(); ctx.arc(10 - a.recoil, -34.5, 3, 0, Math.PI * 2); ctx.fill();
  if (a.flash) muzzle(ctx, 14 - a.recoil, -34.5, 1.1);
  limb(ctx, 8, -22, 13, -15, 3.5, PAL.metal);
  ctx.restore();
}

function rotor(ctx, x, y, r, now) {
  ctx.fillStyle = 'rgba(230,240,245,0.45)';
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 1.5;
  const k = Math.cos(now * 40) * r;
  ctx.beginPath(); ctx.moveTo(x - k, y - 1); ctx.lineTo(x + k, y + 1); ctx.stroke();
}

function drone(ctx, u, enemy) {
  const now = performance.now() / 1000;
  const a = attackPose(u);
  const body = enemy ? '#6d3a8a' : PAL.olive;
  limb(ctx, -12, -6, 12, -6, 2.5, PAL.metalDark);
  for (const x of [-12, 12]) rotor(ctx, x, -9, 9, now + x);
  if (enemy) {
    blob(ctx, 0, -4, 11, 5, body);
    ctx.fillStyle = col('#ff3b3b');
    for (const x of [6, 9]) { ctx.beginPath(); ctx.arc(x, -6, 2, 0, Math.PI * 2); ctx.fill(); }
    limb(ctx, -4, 0, 4 - a.recoil, 5, 2, PAL.metalDark);
    if (a.flash) muzzle(ctx, 5 - a.recoil, 6, 0.8);
  } else {
    rr(ctx, -8, -9, 16, 8, 3, body);
    ctx.fillStyle = '#9cf06b'; ctx.beginPath(); ctx.arc(6, -5, 1.8, 0, Math.PI * 2); ctx.fill();
    blob(ctx, 0 - a.recoil, 1, 4, 3, PAL.metalDark);
  }
}

function tank(ctx, u) {
  const now = performance.now() / 1000;
  const a = attackPose(u);
  rr(ctx, -16, -9, 32, 9, 4, PAL.black);
  ctx.fillStyle = '#6d6f73';
  for (let i = 0; i < 5; i++) {
    const x = -12 + i * 6, r = 2.6;
    ctx.beginPath(); ctx.arc(x, -4.5, r, 0, Math.PI * 2); ctx.fill();
    if (u.moving) { ctx.strokeStyle = PAL.outline; ctx.lineWidth = 1; ctx.beginPath(); const t = (u.walkPhase || 0) + i; ctx.moveTo(x, -4.5); ctx.lineTo(x + Math.cos(t) * r, -4.5 + Math.sin(t) * r); ctx.stroke(); }
  }
  ctx.beginPath(); ctx.moveTo(-15, -9); ctx.lineTo(15, -9); ctx.lineTo(11, -17); ctx.lineTo(-12, -17); ctx.closePath();
  ctx.fillStyle = col(PAL.olive); ctx.fill(); outl(ctx);
  ctx.fillStyle = col(PAL.camo); ctx.beginPath(); ctx.ellipse(-4, -13, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
  limb(ctx, 2 - a.recoil, -21, 22 - a.recoil, -22, 4, '#56662d');
  blob(ctx, -1, -21, 8, 5.5, '#7c9440');
  if (a.flash) muzzle(ctx, 24 - a.recoil, -22, 1.2);
  void now;
}

function titan(ctx, u) {
  const now = performance.now() / 1000;
  const walk = u.moving ? Math.sin(u.walkPhase || 0) : 0;
  const a = attackPose(u);
  rr(ctx, -9 - walk * 3, -14, 7, 14, 2, PAL.metalDark);
  rr(ctx, 3 + walk * 3, -14, 7, 14, 2, shade(PAL.metalDark, -0.2));
  ctx.save(); ctx.translate(a.lean, -Math.abs(walk) * 1.5);
  rr(ctx, -13, -36, 26, 23, 5, '#4b4f58');
  rr(ctx, -10, -33, 8, 6, 2, PAL.red);
  rr(ctx, 3, -33, 8, 6, 2, PAL.red);
  const pulse = 3 + Math.sin(now * 5) * 1;
  ctx.fillStyle = '#ff5a2a'; ctx.beginPath(); ctx.arc(0, -22, pulse, 0, Math.PI * 2); ctx.fill(); outl(ctx, 1.5);
  rr(ctx, -5, -43, 10, 8, 3, PAL.metal);
  ctx.fillStyle = '#ff2d2d'; ctx.fillRect(-3, -40, 7, 2);
  limb(ctx, -12, -32, -17, -18 + walk * 2, 5, PAL.metalDark);
  rr(ctx, 9 - a.recoil, -35, 18, 8, 3, PAL.metalDark);
  ctx.fillStyle = '#b6ff5a'; ctx.beginPath(); ctx.arc(26 - a.recoil, -31, 3, 0, Math.PI * 2); ctx.fill();
  if (a.flash) muzzle(ctx, 29 - a.recoil, -31, 1.3);
  ctx.restore();
}

const RIGS = {
  soldier: (c, u) => humanoid(c, u, HUMANS.soldier),
  sniper: (c, u) => humanoid(c, u, HUMANS.sniper),
  elite: (c, u) => humanoid(c, u, HUMANS.elite),
  brutus, chispa, lanzarrocas, titan, tank,
  drone: (c, u) => drone(c, u, false),
  zangano: (c, u) => drone(c, u, true),
};

/** Dibuja el cuerpo de una unidad con los pies en (0,0) del contexto actual. */
export function drawUnitRig(ctx, u) {
  (RIGS[u.type] || RIGS.soldier)(ctx, u);
}

/** Dibuja una unidad en el mundo: sombra, cuerpo animado y barra de vida (solo si está herida). */
export function drawUnit(ctx, u) {
  const p = gridToWorld(u.x, u.y);
  const k = (SIZES[u.type] || 1) * (u.scale ?? 1);
  const air = AIR_Z[u.type] || 0;
  const hover = air ? Math.sin(performance.now() / 300 + (u.id || 0)) * 3 : 0;
  ctx.fillStyle = `rgba(20,30,10,${air ? 0.18 : 0.3})`;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 10 * k, 5 * k, 0, 0, Math.PI * 2); ctx.fill();
  const fade = u.alive === false ? Math.max(0, 1 - (u.deadT || 0) / 0.5) : 1;
  if (fade <= 0) return;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(p.x + (u.push?.x || 0), p.y - air - hover - (u.jump || 0) + (u.push?.y || 0));
  const shrink = u.alive === false && u.body === 'organic' ? fade : 1;
  ctx.scale((u.facing || 1) * k * shrink, k * (u.alive === false && u.body === 'organic' ? 0.5 + fade * 0.5 : 1));
  white = (u.flash || 0) > 0;
  drawUnitRig(ctx, u);
  white = false;
  ctx.restore();
  if (u.alive !== false && u.hp < u.maxHp && !u.boss) {
    const w = 22 * Math.min(1.6, k), y = p.y - air - hover - 42 * k - 4;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(p.x - w / 2 - 1, y - 1, w + 2, 5);
    ctx.fillStyle = u.team === 'att' ? '#7ddc4a' : '#ef5350';
    ctx.fillRect(p.x - w / 2, y, w * Math.max(0, u.hp / u.maxHp), 3);
  }
}

/** Altura aproximada (px) de la boca del arma, para sacar proyectiles desde ahí. */
export const muzzleHeight = (type) => (AIR_Z[type] || 0) + 20 * (SIZES[type] || 1);

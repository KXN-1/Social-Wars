// render/shapes.js — Primitivas isométricas con estilo (volumen, contorno y textura) para construir edificios.
// Coordenadas locales: (x, y) en casillas desde la esquina superior de la huella y z en píxeles hacia arriba.
import { PAL, OUTLINE_W, faceColors } from './palette.js';
import { fillPoly, pathPoly, speckle, rivets, strokeOutline } from './textures.js';
import { shade, mulberry32 } from '../utils.js';

/** Proyección local: casilla (x, y) a altura z -> píxel relativo al anclaje. */
export const isoP = (x, y, z = 0) => ({ x: (x - y) * 32, y: (x + y) * 16 - z });

/**
 * Caja isométrica. tex: 'concrete' | 'metal' | 'camo' | 'wood' | 'plain'.
 * Devuelve las caras para poder añadir detalles (ventanas, rayas…).
 */
export function box(g, x0, y0, x1, y1, z0, z1, base, tex = 'plain', seed = 1) {
  const c = faceColors(base);
  const left = [isoP(x0, y1, z0), isoP(x1, y1, z0), isoP(x1, y1, z1), isoP(x0, y1, z1)];
  const right = [isoP(x1, y1, z0), isoP(x1, y0, z0), isoP(x1, y0, z1), isoP(x1, y1, z1)];
  const top = [isoP(x0, y0, z1), isoP(x1, y0, z1), isoP(x1, y1, z1), isoP(x0, y1, z1)];
  fillPoly(g, left, c.left);
  fillPoly(g, right, c.right);
  fillPoly(g, top, c.top);
  texture(g, tex, { left, right, top }, seed, base, { x0, y0, x1, y1, z0, z1 });
  // Brillo en la arista superior izquierda (luz desde arriba-izquierda)
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(top[3].x + 2, top[3].y); g.lineTo(top[0].x, top[0].y + 1.5); g.stroke();
  return { left, right, top };
}

/** Aplica la textura del material a las caras. */
function texture(g, tex, f, seed, base, b) {
  if (tex === 'concrete') {
    speckle(g, f.left, 'rgba(0,0,0,0.10)', 40, seed, 1.4);
    speckle(g, f.right, 'rgba(0,0,0,0.12)', 30, seed + 1, 1.4);
    speckle(g, f.top, 'rgba(255,255,255,0.25)', 25, seed + 2, 1.2);
  } else if (tex === 'metal') {
    // Paneles de chapa con remaches
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.lineWidth = 1;
    const n = Math.max(2, Math.round((b.x1 - b.x0) * 2));
    for (let i = 1; i < n; i++) {
      const x = b.x0 + ((b.x1 - b.x0) * i) / n;
      g.beginPath(); const a = isoP(x, b.y1, b.z0), c2 = isoP(x, b.y1, b.z1); g.moveTo(a.x, a.y); g.lineTo(c2.x, c2.y); g.stroke();
    }
    rivets(g, isoP(b.x0, b.y1, b.z1 - 3), isoP(b.x1, b.y1, b.z1 - 3), n * 2);
    rivets(g, isoP(b.x1, b.y1, b.z1 - 3), isoP(b.x1, b.y0, b.z1 - 3), n * 2, '#b9c4ca');
  } else if (tex === 'camo') {
    const rng = mulberry32(seed);
    for (const face of [f.left, f.right, f.top]) {
      g.save(); pathPoly(g, face); g.clip();
      for (let i = 0; i < 9; i++) {
        const p = face[Math.floor(rng() * face.length)];
        g.fillStyle = rng() < 0.5 ? shade(base, -0.3) : shade(base, 0.2);
        g.beginPath(); g.ellipse(p.x + (rng() - 0.5) * 40, p.y + (rng() - 0.5) * 20, 8 + rng() * 8, 4 + rng() * 4, rng(), 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
  } else if (tex === 'wood') {
    g.strokeStyle = 'rgba(60,30,10,0.35)';
    g.lineWidth = 1;
    for (let z = b.z0 + 4; z < b.z1; z += 4) {
      const a = isoP(b.x0, b.y1, z), c2 = isoP(b.x1, b.y1, z);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(c2.x, c2.y); g.stroke();
    }
  }
}

/** Cilindro vertical (silos, torres de refrigeración). r en casillas. */
export function cylinder(g, cx, cy, r, z0, z1, base, bands = 0) {
  const c = isoP(cx, cy), rx = r * 45, ry = r * 22.6;
  const grad = g.createLinearGradient(c.x - rx, 0, c.x + rx, 0);
  grad.addColorStop(0, shade(base, 0.15));
  grad.addColorStop(0.45, base);
  grad.addColorStop(1, shade(base, -0.35));
  g.beginPath();
  g.ellipse(c.x, c.y - z0, rx, ry, 0, 0, Math.PI);
  g.lineTo(c.x - rx, c.y - z1);
  g.ellipse(c.x, c.y - z1, rx, ry, 0, Math.PI, 0, true);
  g.closePath();
  g.fillStyle = grad; g.fill(); strokeOutline(g);
  for (let i = 1; i <= bands; i++) {
    const z = z0 + ((z1 - z0) * i) / (bands + 1);
    g.beginPath(); g.ellipse(c.x, c.y - z, rx, ry, 0, 0, Math.PI);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5; g.stroke();
  }
  g.beginPath(); g.ellipse(c.x, c.y - z1, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = shade(base, 0.25); g.fill(); strokeOutline(g);
}

/** Prisma tipo carpa a lo largo del eje x. */
export function tentPrism(g, x0, y0, x1, y1, z0, zr, base, tex = 'camo', seed = 3) {
  const ym = (y0 + y1) / 2;
  const back = [isoP(x0, y0, z0), isoP(x1, y0, z0), isoP(x1, ym, zr), isoP(x0, ym, zr)];
  const front = [isoP(x0, ym, zr), isoP(x1, ym, zr), isoP(x1, y1, z0), isoP(x0, y1, z0)];
  const end = [isoP(x1, y0, z0), isoP(x1, y1, z0), isoP(x1, ym, zr)];
  fillPoly(g, back, shade(base, 0.15));
  fillPoly(g, front, base);
  if (tex === 'camo') texture(g, 'camo', { left: front, right: end, top: back }, seed, base, {});
  fillPoly(g, end, shade(base, -0.3));
  return { front, end };
}

/** Hangar de techo curvo (semicilindro a lo largo de x). */
export function quonset(g, x0, y0, x1, y1, z0, base, seg = 8) {
  const ym = (y0 + y1) / 2, r = (y1 - y0) / 2, hz = r * 40;
  const prof = [];
  for (let i = 0; i <= seg; i++) {
    const a = Math.PI - (Math.PI * i) / seg;
    prof.push({ y: ym + Math.cos(a) * r, z: z0 + Math.sin(a) * hz, a });
  }
  for (let i = 0; i < seg; i++) {
    const p = prof[i], q = prof[i + 1];
    const light = 0.25 - (i / seg) * 0.4;
    fillPoly(g, [isoP(x0, p.y, p.z), isoP(x1, p.y, p.z), isoP(x1, q.y, q.z), isoP(x0, q.y, q.z)], shade(base, light), false);
  }
  pathPoly(g, prof.map((p) => isoP(x0, p.y, p.z)).concat(prof.slice().reverse().map((p) => isoP(x1, p.y, p.z))));
  strokeOutline(g);
  const end = prof.map((p) => isoP(x1, p.y, p.z));
  fillPoly(g, end, shade(base, -0.3));
  return { end, hz };
}

/** Ventana blindada sobre la cara izquierda (plano y = yy). Devuelve su centro (para luces nocturnas). */
export function windowLeft(g, xa, xb, yy, za, zb, glass = PAL.glass) {
  const pts = [isoP(xa, yy, za), isoP(xb, yy, za), isoP(xb, yy, zb), isoP(xa, yy, zb)];
  fillPoly(g, pts, PAL.black);
  const inner = [isoP(xa + 0.04, yy, za + 2), isoP(xb - 0.04, yy, za + 2), isoP(xb - 0.04, yy, zb - 2), isoP(xa + 0.04, yy, zb - 2)];
  fillPoly(g, inner, glass, false);
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(inner[0].x + 2, inner[0].y - 3); g.lineTo(inner[3].x + 4, inner[3].y + 2); g.stroke();
  return isoP((xa + xb) / 2, yy, (za + zb) / 2);
}

/** Ventana blindada sobre la cara derecha (plano x = xx). */
export function windowRight(g, xx, ya, yb, za, zb, glass = PAL.glass) {
  const pts = [isoP(xx, yb, za), isoP(xx, ya, za), isoP(xx, ya, zb), isoP(xx, yb, zb)];
  fillPoly(g, pts, PAL.black);
  const inner = [isoP(xx, yb - 0.04, za + 2), isoP(xx, ya + 0.04, za + 2), isoP(xx, ya + 0.04, zb - 2), isoP(xx, yb - 0.04, zb - 2)];
  fillPoly(g, inner, shade(glass, -0.25), false);
  return isoP(xx, (ya + yb) / 2, (za + zb) / 2);
}

/** Fila de sacos de arena entre dos puntos del suelo (en casillas). */
export function sandbagLine(g, ax, ay, bx, by, rows = 2) {
  const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) * 3));
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < n; i++) {
      const t = (i + (r % 2) * 0.5) / n;
      if (t > 1) continue;
      const p = isoP(ax + (bx - ax) * t, ay + (by - ay) * t, 3 + r * 5);
      g.beginPath(); g.ellipse(p.x, p.y, 7, 4, 0, 0, Math.PI * 2);
      g.fillStyle = r % 2 ? '#c9b07a' : '#bba26b'; g.fill();
      g.strokeStyle = PAL.outline; g.lineWidth = 1.6; g.stroke();
    }
  }
}

/** Antena de celosía con luz roja en la punta. Devuelve la posición de la luz. */
export function antennaMast(g, x, y, z, h) {
  const b = isoP(x, y, z), t = isoP(x, y, z + h);
  g.strokeStyle = PAL.outline; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(b.x - 4, b.y); g.lineTo(t.x, t.y); g.lineTo(b.x + 4, b.y); g.stroke();
  g.strokeStyle = '#e8e8e8'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(b.x - 4, b.y); g.lineTo(t.x, t.y); g.lineTo(b.x + 4, b.y); g.stroke();
  g.strokeStyle = PAL.red; g.lineWidth = 1.2;
  for (let i = 1; i < 6; i++) {
    const yy = b.y - (h * i) / 6, w = 4 * (1 - i / 6);
    g.beginPath(); g.moveTo(b.x - w, yy); g.lineTo(b.x + w, yy); g.stroke();
  }
  return { x: t.x, y: t.y - 2 };
}

/** Mástil con bandera ondeante (diseño propio: franjas verde y blanco con estrella). */
export function flagOn(g, x, y, z, h, color = PAL.olive) {
  const b = isoP(x, y, z), t = isoP(x, y, z + h);
  g.strokeStyle = PAL.outline; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(t.x, t.y); g.stroke();
  g.strokeStyle = '#d8d8d8'; g.lineWidth = 1.5; g.stroke();
  g.beginPath();
  g.moveTo(t.x, t.y + 1);
  g.bezierCurveTo(t.x + 8, t.y - 3, t.x + 14, t.y + 5, t.x + 22, t.y + 1);
  g.lineTo(t.x + 22, t.y + 13);
  g.bezierCurveTo(t.x + 14, t.y + 17, t.x + 8, t.y + 9, t.x, t.y + 13);
  g.closePath();
  g.fillStyle = color; g.fill(); strokeOutline(g, 2);
  starShape(g, t.x + 10, t.y + 7, 3.5, PAL.yellow);
}

/** Estrella de 5 puntas con contorno. */
export function starShape(g, cx, cy, r, color) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
  g.fillStyle = color; g.fill();
  g.strokeStyle = PAL.outline; g.lineWidth = 1.2; g.stroke();
}

/** Panel solar sobre un techo a altura z. */
export function solarPanel(g, x0, y0, x1, y1, z) {
  const pts = [isoP(x0, y0, z + 4), isoP(x1, y0, z + 4), isoP(x1, y1, z), isoP(x0, y1, z)];
  fillPoly(g, pts, '#26457a');
  g.strokeStyle = 'rgba(160,200,255,0.6)'; g.lineWidth = 0.8;
  for (let i = 1; i < 3; i++) {
    const t = i / 3;
    const a = isoP(x0 + (x1 - x0) * t, y0, z + 4), b = isoP(x0 + (x1 - x0) * t, y1, z);
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
}

/** Caja de suministros con cinchas. */
export function crate(g, x, y, z, s, color = '#a87b45') {
  const f = box(g, x, y, x + s, y + s, z, z + s * 30, color, 'wood');
  g.strokeStyle = PAL.outline; g.lineWidth = 1.5;
  const m = isoP(x + s / 2, y + s, z), m2 = isoP(x + s / 2, y + s, z + s * 30);
  g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m2.x, m2.y); g.stroke();
  return f;
}

/** Franjas de peligro amarillas y negras sobre una cara (4 puntos). */
export function hazardStripes(g, face) {
  g.save(); pathPoly(g, face); g.clip();
  const xs = face.map((p) => p.x), ys = face.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  g.fillStyle = PAL.yellow; g.fillRect(minX, minY, maxX - minX, maxY - minY);
  g.fillStyle = PAL.black;
  for (let x = minX - 40; x < maxX + 40; x += 10) {
    g.beginPath(); g.moveTo(x, maxY); g.lineTo(x + 5, maxY); g.lineTo(x + 25, minY); g.lineTo(x + 20, minY); g.fill();
  }
  g.restore();
  pathPoly(g, face); strokeOutline(g, 1.5);
}

/** Tubería gruesa entre dos puntos locales. */
export function pipe(g, a, b, color = PAL.metal) {
  g.lineCap = 'round';
  g.strokeStyle = PAL.outline; g.lineWidth = 7;
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  g.strokeStyle = color; g.lineWidth = 4; g.stroke();
}

/** Crecimientos alienígenas (cristales morados) para las estructuras invasoras. */
export function alienGrowth(g, x, y, z, seed) {
  const rng = mulberry32(seed);
  const c = isoP(x, y, z);
  for (let i = 0; i < 4; i++) {
    const dx = (rng() - 0.5) * 30, h = 10 + rng() * 16;
    g.beginPath();
    g.moveTo(c.x + dx - 4, c.y);
    g.lineTo(c.x + dx, c.y - h);
    g.lineTo(c.x + dx + 4, c.y);
    g.closePath();
    g.fillStyle = i % 2 ? '#b45cc9' : '#7d3aa0'; g.fill();
    g.strokeStyle = PAL.outline; g.lineWidth = OUTLINE_W * 0.7; g.stroke();
  }
}

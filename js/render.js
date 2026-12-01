// render.js — Dibujo del mundo isométrico: suelo, edificios, tropas, proyectiles y efectos.
import { CONFIG, BUILDINGS, RESOURCES } from './data.js';
import { view, camera, gridToWorld, screenToWorld, sizeOf, TILE_W, TILE_H } from './map.js';
import { readyToCollect } from './buildings.js';
import { mulberry32, shade, Ease } from './utils.js';

const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
let groundCache = null;
const popAnims = new Map(); // id de edificio -> instante en que empezó su animación de "pop"

/** Marca un edificio para que haga una animación de rebote. */
export function popBuilding(id) {
  popAnims.set(id, performance.now());
}

/** Genera una vez el suelo (césped + arena) en un canvas aparte para dibujarlo rápido. */
function buildGround() {
  const n = CONFIG.gridSize, pad = 60;
  const c = document.createElement('canvas');
  c.width = n * TILE_W + pad * 2;
  c.height = n * TILE_H + pad * 2;
  const g = c.getContext('2d');
  const ox = c.width / 2, oy = pad;
  const rng = mulberry32(7);
  // Borde de arena
  diamondPath(g, ox, oy - 18, n * TILE_W + 52, n * TILE_H + 26);
  g.fillStyle = '#f1dca0';
  g.fill();
  // Casillas de césped
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      const w = gridToWorld(x, y);
      const v = ((x + y) % 2 ? 0 : 0.04) + rng() * 0.05;
      g.fillStyle = shade('#7cc35b', -v);
      diamondPath(g, ox + w.x, oy + w.y, TILE_W, TILE_H);
      g.fill();
    }
  }
  return { canvas: c, ox, oy };
}

/** Traza un rombo cuyo vértice superior está en (x, y). */
function diamondPath(g, x, y, w, h) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w / 2, y + h / 2);
  g.lineTo(x, y + h);
  g.lineTo(x - w / 2, y + h / 2);
  g.closePath();
}

/** Esquinas de la huella de un rectángulo de casillas (con margen interior pad). */
function footprint(x, y, s, pad = 0) {
  return {
    t: gridToWorld(x + pad, y + pad),
    r: gridToWorld(x + s - pad, y + pad),
    b: gridToWorld(x + s - pad, y + s - pad),
    l: gridToWorld(x + pad, y + s - pad),
  };
}

function poly(ctx, pts, fill, stroke) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

const up = (p, h) => ({ x: p.x, y: p.y - h });

/** Dibuja un prisma isométrico (caja) sobre la huella f. */
function drawBox(ctx, f, h, wall, roof) {
  const line = 'rgba(0,0,0,0.25)';
  poly(ctx, [f.l, f.b, up(f.b, h), up(f.l, h)], shade(wall, -0.22), line);
  poly(ctx, [f.b, f.r, up(f.r, h), up(f.b, h)], wall, line);
  poly(ctx, [up(f.t, h), up(f.r, h), up(f.b, h), up(f.l, h)], roof, line);
}

function drawEmoji(ctx, icon, x, y, size) {
  if (!icon) return;
  ctx.font = `${size}px ${EMOJI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, x, y);
}

function bar(ctx, x, y, w, pct, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, pct)), 4);
}

function drawTree(ctx, b) {
  const c = gridToWorld(b.x + 0.5, b.y + 0.5);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4e2a';
  ctx.fillRect(c.x - 3, c.y - 16, 6, 16);
  const greens = ['#2e8b3e', '#3fa34d', '#56b85c'];
  [[0, -30, 14], [-8, -22, 11], [8, -22, 11]].forEach(([dx, dy, r], i) => {
    ctx.fillStyle = greens[i];
    ctx.beginPath(); ctx.arc(c.x + dx, c.y + dy, r, 0, Math.PI * 2); ctx.fill();
  });
}

function drawFlowers(ctx, b) {
  const c = gridToWorld(b.x + 0.5, b.y + 0.5);
  const rng = mulberry32(b.id * 31 + b.x);
  const cols = ['#ff6b9a', '#ffd23f', '#ffffff', '#b388ff', '#ff8a3d'];
  for (let i = 0; i < 7; i++) {
    const x = c.x + (rng() - 0.5) * 30, y = c.y + (rng() - 0.5) * 12;
    ctx.fillStyle = '#3b8f3a'; ctx.fillRect(x - 0.5, y - 6, 1.5, 6);
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.arc(x, y - 7, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRubble(ctx, b) {
  const s = sizeOf(b.type);
  const f = footprint(b.x, b.y, s, 0.15);
  poly(ctx, [f.t, f.r, f.b, f.l], 'rgba(70,55,45,0.55)');
  const c = gridToWorld(b.x + s / 2, b.y + s / 2);
  const rng = mulberry32(b.id * 13);
  for (let i = 0; i < 5 * s; i++) {
    ctx.fillStyle = rng() < 0.5 ? '#8a8178' : '#5d544c';
    ctx.fillRect(c.x + (rng() - 0.5) * 22 * s, c.y + (rng() - 0.5) * 10 * s - 3, 5, 4);
  }
}

/** Factor de escala de la animación de "pop" (rebote al terminar una obra). */
function popScale(id) {
  const t0 = popAnims.get(id);
  if (t0 == null) return 1;
  const p = (performance.now() - t0) / 450;
  if (p >= 1) { popAnims.delete(id); return 1; }
  return 0.6 + 0.4 * Ease.outBack(p);
}

/** Dibuja un edificio (de la base del jugador o de una base enemiga). */
function drawBuilding(ctx, b, opts) {
  const d = BUILDINGS[b.type];
  if (b.alive === false) return drawRubble(ctx, b);
  const s = d.size;
  const base = gridToWorld(b.x + s / 2, b.y + s);
  const k = popScale(b.id);
  ctx.save();
  if (k !== 1) { ctx.translate(base.x, base.y); ctx.scale(k, k); ctx.translate(-base.x, -base.y); }
  if (d.decor === 'tree') drawTree(ctx, b);
  else if (d.decor === 'flowers') drawFlowers(ctx, b);
  else drawSolid(ctx, b, d, opts);
  ctx.restore();
  drawOverlays(ctx, b, d, opts);
}

/** Edificio con forma de caja + icono. */
function drawSolid(ctx, b, d, opts) {
  const s = d.size;
  const f = footprint(b.x, b.y, s, s === 1 ? 0.08 : 0.12);
  const top = gridToWorld(b.x + s / 2, b.y + s / 2);
  const underConstruction = b.level === 0 && b.build;
  const h = underConstruction ? d.height * 0.4 : d.height;
  if (opts.selectedId === b.id) {
    // Contorno amarillo pulsante en el suelo (se dibuja antes que la caja)
    ctx.strokeStyle = `rgba(255,235,59,${0.6 + 0.4 * Math.sin(performance.now() / 150)})`;
    ctx.lineWidth = 3;
    const ff = footprint(b.x - 0.15, b.y - 0.15, s + 0.3, 0);
    poly(ctx, [ff.t, ff.r, ff.b, ff.l], 'rgba(255,235,59,0.25)');
    ctx.stroke();
  }
  if (underConstruction) drawBox(ctx, f, h, '#c9a26b', '#e3c08a');
  else drawBox(ctx, f, h, d.color, d.roof);
  const icon = underConstruction ? '🚧' : d.icon;
  drawEmoji(ctx, icon, top.x, top.y - h - 6 - s * 3, 14 + s * 8);
  if (b.build && !underConstruction) drawEmoji(ctx, '🔨', top.x + 16 * s, top.y - h - 4, 16);
}

/** Barras de vida/progreso, burbujas de recoger y nivel. */
function drawOverlays(ctx, b, d, opts) {
  const s = d.size;
  const top = gridToWorld(b.x + s / 2, b.y + s / 2);
  const h = d.height || 30;
  if (b.build && !opts.battle) {
    const p = (Date.now() - b.build.start) / (b.build.end - b.build.start);
    bar(ctx, top.x, top.y - h - 30 - s * 6, 22 + s * 10, p, '#4fc3f7');
  }
  if (opts.battle && b.hp < b.maxHp && !d.decor) {
    bar(ctx, top.x, top.y - h - 24 - s * 4, 20 + s * 10, b.hp / b.maxHp, b.hp / b.maxHp > 0.4 ? '#66bb6a' : '#ef5350');
  }
  if (!opts.battle && readyToCollect(b)) {
    const y = top.y - h - 40 - s * 6 + Math.sin(performance.now() / 250 + b.id) * 4;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(top.x, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 2; ctx.stroke();
    drawEmoji(ctx, RESOURCES[d.produces].icon, top.x, y + 1, 15);
  }
  if (b.level > 0 && !d.decor && b.type !== 'wall') {
    const p = gridToWorld(b.x + s, b.y + s / 2);
    ctx.fillStyle = 'rgba(30,30,60,0.8)';
    ctx.beginPath(); ctx.arc(p.x - 6, p.y - 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.level, p.x - 6, p.y - 3.5);
  }
}

/** Dibuja una tropa. */
function drawUnit(ctx, u) {
  const p = gridToWorld(u.x, u.y);
  const r = u.type === 'giant' ? 15 : 11;
  const bob = u.moving ? Math.abs(Math.sin(performance.now() / 120 + u.bob)) * 3 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = u.team === 'att' ? '#2f80ed' : '#d64545';
  ctx.beginPath(); ctx.arc(p.x, p.y - r - bob, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  drawEmoji(ctx, u.st.icon, p.x, p.y - r - bob, r * 1.4);
  if (u.hp < u.maxHp) bar(ctx, p.x, p.y - r * 2 - 10 - bob, 20, u.hp / u.maxHp, u.team === 'att' ? '#64b5f6' : '#ef5350');
}

function drawProjectile(ctx, pr) {
  const t = pr.t / pr.dur;
  const a = gridToWorld(pr.x, pr.y), b = gridToWorld(pr.tx, pr.ty);
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 30 - 20;
  ctx.fillStyle = pr.kind === 'magic' ? '#ce93d8' : pr.kind === 'tower' ? '#ffcc80' : '#795548';
  ctx.beginPath(); ctx.arc(x, y, pr.kind === 'magic' ? 5 : 3, 0, Math.PI * 2); ctx.fill();
}

function drawEffect(ctx, fx) {
  const p = gridToWorld(fx.x, fx.y);
  const t = fx.t / fx.dur;
  ctx.globalAlpha = 1 - t;
  if (fx.kind === 'boom') {
    ctx.fillStyle = '#ff9800';
    ctx.beginPath(); ctx.arc(p.x, p.y - 15, 10 + t * 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffeb3b';
    ctx.beginPath(); ctx.arc(p.x, p.y - 15, 5 + t * 20, 0, Math.PI * 2); ctx.fill();
  } else if (fx.kind === 'splash') {
    ctx.strokeStyle = '#ba68c8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, fx.r * TILE_W * 0.5 * t + 4, fx.r * TILE_H * 0.5 * t + 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(p.x, p.y - 10, 4 + t * 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Fantasma del edificio que se está colocando o moviendo. */
function drawGhost(ctx, ghost) {
  const d = BUILDINGS[ghost.type];
  const f = footprint(ghost.x, ghost.y, d.size, 0);
  poly(ctx, [f.t, f.r, f.b, f.l], ghost.valid ? 'rgba(76,175,80,0.45)' : 'rgba(244,67,54,0.45)', '#fff');
  ctx.globalAlpha = 0.7;
  drawBuilding(ctx, { id: -1, type: ghost.type, x: ghost.x, y: ghost.y, level: 1, build: null }, {});
  ctx.globalAlpha = 1;
}

/** Sombreado rojo de las casillas donde no se puede desplegar. */
function drawNoDeploy(ctx, grid) {
  const n = CONFIG.gridSize;
  ctx.fillStyle = 'rgba(229,57,53,0.24)';
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      if (!grid[y * n + x]) continue;
      const w = gridToWorld(x, y);
      diamondPath(ctx, w.x, w.y, TILE_W, TILE_H);
      ctx.fill();
    }
  }
}

/** Dibuja la escena completa. opts: { buildings, units, projectiles, effects, ghost, selectedId, battle, noDeploy } */
export function drawWorld(ctx, opts) {
  if (!groundCache) groundCache = buildGround();
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, view.h);
  sky.addColorStop(0, opts.battle ? '#2b6f93' : '#3fa7d6');
  sky.addColorStop(1, opts.battle ? '#1d4f6b' : '#2b86b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.drawImage(groundCache.canvas, -groundCache.ox, -groundCache.oy);
  if (opts.noDeploy) drawNoDeploy(ctx, opts.noDeploy);
  const items = opts.buildings.map((b) => ({ d: b.x + b.y + sizeOf(b.type), f: () => drawBuilding(ctx, b, opts) }));
  (opts.units || []).forEach((u) => items.push({ d: u.x + u.y + 0.01, f: () => drawUnit(ctx, u) }));
  items.sort((a, b) => a.d - b.d).forEach((it) => it.f());
  if (opts.ghost) drawGhost(ctx, opts.ghost);
  (opts.projectiles || []).forEach((p) => drawProjectile(ctx, p));
  (opts.effects || []).forEach((fx) => drawEffect(ctx, fx));
  ctx.restore();
}

/** Devuelve el edificio bajo el punto de pantalla (sx, sy), priorizando el que está delante. */
export function pickBuilding(list, sx, sy) {
  const w = screenToWorld(sx, sy);
  const sorted = [...list].sort((a, b) => (b.x + b.y + sizeOf(b.type)) - (a.x + a.y + sizeOf(a.type)));
  for (const b of sorted) {
    const d = BUILDINGS[b.type], s = d.size;
    const left = gridToWorld(b.x, b.y + s).x, right = gridToWorld(b.x + s, b.y).x;
    const top = gridToWorld(b.x, b.y).y - (d.height || 34) - 10;
    const bottom = gridToWorld(b.x + s, b.y + s).y;
    if (w.x >= left && w.x <= right && w.y >= top && w.y <= bottom) return b;
  }
  return null;
}

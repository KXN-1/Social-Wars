// render/scene.js — Composición del frame: terreno, caminos, parcelas, grilla (solo al construir), edificios
// con partes animadas, unidades, proyectiles, partículas, cielo y noche con luces de la base.
import { CONFIG, BUILDINGS, RESOURCES } from '../data.js';
import { PAL } from './palette.js';
import { view, camera, gridToWorld, screenToWorld, TILE_W, TILE_H, shakeOffset } from './isometric.js';
import { getBuildingSprite, getRubbleSprite, drawTurretGun, drawRadarDish, drawCracks } from './buildingsArt.js';
import { drawSprite, cachedSprite } from './textures.js';
import { drawUnit } from './unitsArt.js';
import { iconCanvas, RES_ICON } from './icons.js';
import { drawParticles, drawDecals, spawnParticle } from '../fx/particles.js';
import { ambient, drawHelicopter, drawCloudShadows, nightFactor } from '../world/ambient.js';
import { readyToCollect } from '../buildings.js';
import { parcelOrigin, parcelUnlockable, nextParcelCost, sizeOf } from '../map.js';
import { state } from '../state.js';
import { turretStats } from '../data.js';
import { mulberry32 } from '../utils.js';

const N = CONFIG.gridSize;
/** Último sprite dibujado de cada edificio (WeakMap: no se guarda en la partida). */
const sprOf = new WeakMap();

/**
 * Dibuja la escena. opts: { terrain, roads, buildings, units, faction, ghost, selectedId, battle,
 * noDeploy, projectiles, beams, extraSky(ctx), dt }
 */
export function drawScene(ctx, opts) {
  const sh = shakeOffset();
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.fillStyle = '#9fc7d8';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(view.w / 2 + sh.x, view.h / 2 + sh.y);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  if (opts.terrain) ctx.drawImage(opts.terrain.canvas, -opts.terrain.ox, -opts.terrain.oy);
  if (opts.roads) ctx.drawImage(opts.roads.canvas, -opts.roads.ox, -opts.roads.oy);
  if (!opts.battle) drawParcels(ctx, !!opts.ghost);
  if (opts.ghost) drawGrid(ctx);
  drawDecals(ctx);
  if (opts.noDeploy) drawNoDeploy(ctx, opts.noDeploy);
  if (!opts.battle) drawCloudShadows(ctx);
  // Elementos ordenados por profundidad
  const items = [];
  for (const b of opts.buildings) items.push({ d: b.x + b.y + sizeOf(b.type), f: () => drawBuilding(ctx, b, opts) });
  for (const u of opts.units || []) items.push({ d: u.x + u.y + 0.01, f: () => drawUnit(ctx, u) });
  items.sort((a, b) => a.d - b.d).forEach((it) => it.f());
  if (opts.ghost) drawGhost(ctx, opts.ghost);
  drawProjectiles(ctx, opts.projectiles || [], opts.beams || []);
  drawParticles(ctx);
  if (opts.extraSky) opts.extraSky(ctx);
  if (!opts.battle && ambient.heli) drawHelicopter(ctx, ambient.heli);
  ctx.restore();
  drawNight(ctx, opts, sh);
}

// ================= EDIFICIOS =================

function drawBuilding(ctx, b, opts) {
  const d = BUILDINGS[b.type], s = d.size;
  const a = gridToWorld(b.x, b.y);
  const faction = opts.faction || 'ally';
  if (b.alive === false) return drawCollapsed(ctx, b, a, faction);
  const building = b.level === 0 && b.build;
  if (opts.selectedId === b.id) drawSelection(ctx, b);
  const spr = getBuildingSprite(b.type, b.level || 1, faction, building ? 'build' : 'normal', (b.x * 7 + b.y * 3) % 3);
  sprOf.set(b, spr);
  drawSprite(ctx, spr, a.x, a.y);
  const m = spr.meta;
  if (!building) drawDynamicParts(ctx, b, a, m, opts);
  if (b.build && !opts.battle) constructionFx(ctx, b, a, m, opts.dt || 0.016);
  if (opts.battle && b.hp < b.maxHp && !d.decor) {
    drawCracks(ctx, a.x, a.y + s * 16, s, b.hp / b.maxHp, b.id * 13);
    hpBar(ctx, a.x, a.y + m.top - 8, 18 + s * 10, b.hp / b.maxHp, '#ef5350');
  }
  if (!opts.battle && readyToCollect(b)) collectBubble(ctx, a, m, b, d);
  if (!opts.battle && b.level > 0 && !d.decor && b.type !== 'barrier') levelBadge(ctx, gridToWorld(b.x + s, b.y + s * 0.5), b.level);
  if (m.lights.length) opts._lights?.push({ a, lights: m.lights, id: b.id });
}

/** Cañones de torretas, radar giratorio y humo de chimeneas. */
function drawDynamicParts(ctx, b, a, m, opts) {
  const t = performance.now() / 1000;
  if (b.type === 'turret') {
    const c = gridToWorld(b.x + 1, b.y + 1);
    const ang = opts.battle ? (b.angle ?? 0.8) : Math.sin(t * 0.4 + b.id) * 1.2 + 0.8;
    drawTurretGun(ctx, c.x, c.y - (m.gunZ || 12), ang, turretStats(b.level || 1).kind, b.recoil || 0, opts.faction);
  }
  if (m.dish) drawRadarDish(ctx, a.x + m.dish.x, a.y + m.dish.y, t * 1.5 + b.id);
  if (m.smoke.length && (!opts.battle || b.hp > 0)) {
    for (const p of m.smoke) if (Math.random() < (opts.dt || 0.016) * 2.5) spawnParticle(p.steam ? 'steam' : 'smoke', b.x + p.gx, b.y + p.gy, { z: p.z, vx: 0.15, vy: -0.1 });
  }
}

/** Polvo y chispas mientras se construye, y barra de progreso. */
function constructionFx(ctx, b, a, m, dt) {
  const s = sizeOf(b.type);
  if (Math.random() < dt * 4) spawnParticle(Math.random() < 0.5 ? 'dust' : 'spark', b.x + Math.random() * s, b.y + Math.random() * s, { z: 10 + Math.random() * 20, vz: 40 });
  const p = (Date.now() - b.build.start) / (b.build.end - b.build.start);
  hpBar(ctx, a.x, a.y + m.top - 14, 24 + s * 10, p, '#38c4f0');
}

/** Derrumbe por etapas: el sprite se hunde entre polvo y quedan escombros. */
function drawCollapsed(ctx, b, a, faction) {
  const s = sizeOf(b.type);
  const rub = getRubbleSprite(s);
  drawSprite(ctx, rub, a.x, a.y);
  const t = b.collapseT ?? 9;
  if (t < 0.7 && sprOf.get(b)) {
    const k = t / 0.7;
    ctx.save();
    ctx.beginPath(); ctx.rect(a.x - s * 40, a.y - 300, s * 80, 300 + s * 16);
    ctx.clip();
    drawSprite(ctx, sprOf.get(b), a.x + Math.sin(t * 60) * 2, a.y + k * 60, 1 - k * 0.6);
    ctx.restore();
  }
  void faction;
}

function drawSelection(ctx, b) {
  const s = sizeOf(b.type);
  const pts = [gridToWorld(b.x - 0.1, b.y - 0.1), gridToWorld(b.x + s + 0.1, b.y - 0.1), gridToWorld(b.x + s + 0.1, b.y + s + 0.1), gridToWorld(b.x - 0.1, b.y + s + 0.1)];
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
  ctx.fillStyle = 'rgba(255,235,59,0.25)'; ctx.fill();
  ctx.strokeStyle = `rgba(255,235,59,${0.6 + 0.4 * Math.sin(performance.now() / 150)})`; ctx.lineWidth = 3; ctx.stroke();
}

function hpBar(ctx, x, y, w, pct, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 7);
  ctx.fillStyle = color; ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, pct)), 4);
}

function collectBubble(ctx, a, m, b, d) {
  const y = a.y + m.top - 22 + Math.sin(performance.now() / 250 + b.id) * 4;
  ctx.beginPath(); ctx.arc(a.x, y, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf2'; ctx.fill(); ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(a.x - 5, y + 13); ctx.lineTo(a.x, y + 20); ctx.lineTo(a.x + 5, y + 13); ctx.fillStyle = '#fffdf2'; ctx.fill();
  ctx.drawImage(iconCanvas(RES_ICON[d.produces]), a.x - 11, y - 11, 22, 22);
  void RESOURCES;
}

function levelBadge(ctx, p, lvl) {
  ctx.beginPath();
  ctx.moveTo(p.x - 13, p.y - 12); ctx.lineTo(p.x - 1, p.y - 12); ctx.lineTo(p.x - 1, p.y - 3); ctx.lineTo(p.x - 7, p.y + 1); ctx.lineTo(p.x - 13, p.y - 3); ctx.closePath();
  ctx.fillStyle = '#2f3b22'; ctx.fill(); ctx.strokeStyle = PAL.yellow; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = PAL.yellow; ctx.font = 'bold 9px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(lvl, p.x - 7, p.y - 6);
}

// ================= PARCELAS, GRILLA Y FANTASMA =================

function parcelDebris(i) {
  const P = CONFIG.parcelSize;
  return cachedSprite(`parcel|${i}`, P * TILE_W + 40, P * TILE_H + 80, P * 32 + 20, 50, (g) => {
    const rng = mulberry32(i * 131 + 7);
    const iso = (x, y) => ({ x: (x - y) * 32, y: (x + y) * 16 });
    const c = [iso(0, 0), iso(P, 0), iso(P, P), iso(0, P)];
    g.beginPath(); c.forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
    g.fillStyle = 'rgba(120,95,60,0.45)'; g.fill();
    g.strokeStyle = 'rgba(80,60,35,0.6)'; g.setLineDash([8, 6]); g.lineWidth = 2; g.stroke(); g.setLineDash([]);
    for (let k = 0; k < 26; k++) {
      const x = 0.6 + rng() * (P - 1.2), y = 0.6 + rng() * (P - 1.2), p = iso(x, y), r = rng();
      if (r < 0.45) {
        for (const [dx, dy, rr] of [[-5, -4, 6], [4, -5, 5], [0, -9, 6]]) { g.beginPath(); g.arc(p.x + dx, p.y + dy, rr, 0, Math.PI * 2); g.fillStyle = '#4f8f36'; g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 1.8; g.stroke(); }
      } else if (r < 0.8) {
        for (let j = 0; j < 4; j++) { g.fillStyle = j % 2 ? '#7d6a5a' : PAL.metalDark; g.fillRect(p.x - 8 + rng() * 12, p.y - 6 - rng() * 6, 6 + rng() * 6, 4); g.strokeStyle = PAL.outline; g.lineWidth = 1; g.strokeRect(p.x - 8, p.y - 6, 6, 4); }
      } else {
        g.beginPath(); g.ellipse(p.x, p.y - 4, 12, 6, 0.2, 0, Math.PI * 2); g.fillStyle = '#a0522d'; g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#6d3a1d'; g.fillRect(p.x - 5, p.y - 9, 10, 4);
      }
    }
  });
}

function drawParcels(ctx, placing) {
  for (let i = 0; i < 9; i++) {
    if (state.parcels[i]) continue;
    const o = parcelOrigin(i), a = gridToWorld(o.x, o.y);
    drawSprite(ctx, parcelDebris(i), a.x, a.y);
    if (placing) {
      const P = CONFIG.parcelSize;
      const pts = [gridToWorld(o.x, o.y), gridToWorld(o.x + P, o.y), gridToWorld(o.x + P, o.y + P), gridToWorld(o.x, o.y + P)];
      ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
      ctx.fillStyle = 'rgba(229,57,53,0.18)'; ctx.fill();
    }
    if (parcelUnlockable(i)) drawSign(ctx, gridToWorld(o.x + 5, o.y + 5));
  }
}

/** Cartel de "despejar zona" con precio. */
function drawSign(ctx, p) {
  const cost = nextParcelCost();
  ctx.fillStyle = 'rgba(20,30,10,0.3)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(p.x - 14, p.y); ctx.lineTo(p.x - 14, p.y - 40); ctx.moveTo(p.x + 14, p.y); ctx.lineTo(p.x + 14, p.y - 40); ctx.stroke();
  ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p.x - 38, p.y - 66, 76, 34, 5) : ctx.rect(p.x - 38, p.y - 66, 76, 34);
  ctx.fillStyle = '#f2cf6b'; ctx.fill(); ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = PAL.black;
  for (let x = -36; x < 36; x += 10) ctx.fillRect(p.x + x, p.y - 37, 5, 3);
  ctx.fillStyle = PAL.outline; ctx.font = 'bold 10px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('DESPEJAR', p.x, p.y - 58);
  ctx.font = 'bold 9px sans-serif';
  ctx.fillText(Object.values(cost).map((v) => v.toLocaleString('es-ES')).join(' / '), p.x, p.y - 45);
}

function drawGrid(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    let a = gridToWorld(i, 0), b = gridToWorld(i, N); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    a = gridToWorld(0, i); b = gridToWorld(N, i); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}

function drawGhost(ctx, g) {
  const s = sizeOf(g.type);
  const pts = [gridToWorld(g.x, g.y), gridToWorld(g.x + s, g.y), gridToWorld(g.x + s, g.y + s), gridToWorld(g.x, g.y + s)];
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
  ctx.fillStyle = g.valid ? 'rgba(102,220,90,0.45)' : 'rgba(244,67,54,0.45)'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  const a = gridToWorld(g.x, g.y);
  drawSprite(ctx, getBuildingSprite(g.type, g.level || 1, 'ally'), a.x, a.y, 0.75);
}

function drawNoDeploy(ctx, grid) {
  ctx.fillStyle = 'rgba(229,57,53,0.22)';
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      if (!grid[y * N + x]) continue;
      const w = gridToWorld(x, y);
      ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x + TILE_W / 2, w.y + TILE_H / 2); ctx.lineTo(w.x, w.y + TILE_H); ctx.lineTo(w.x - TILE_W / 2, w.y + TILE_H / 2); ctx.closePath();
      ctx.fill();
    }
  }
}

// ================= PROYECTILES =================

function drawProjectiles(ctx, list, beams) {
  for (const p of list) {
    const k = Math.min(1, p.t / p.dur);
    const ax = p.x + (p.tx - p.x) * k, ay = p.y + (p.ty - p.y) * k, z = p.z + (p.tz - p.z) * k + Math.sin(k * Math.PI) * p.arc;
    const w = gridToWorld(ax, ay);
    if (p.kind === 'bullet') {
      const b = gridToWorld(ax - (p.tx - p.x) * 0.06, ay - (p.ty - p.y) * 0.06);
      ctx.strokeStyle = '#fff2a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, b.y - z); ctx.lineTo(w.x, w.y - z); ctx.stroke();
    } else if (p.kind === 'plasma') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(182,255,90,0.5)'; ctx.beginPath(); ctx.arc(w.x, w.y - z, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eaffc0'; ctx.beginPath(); ctx.arc(w.x, w.y - z, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.fillStyle = p.kind === 'missile' ? PAL.metal : PAL.black;
      ctx.beginPath(); ctx.arc(w.x, w.y - z, p.kind === 'grenade' ? 3.5 : 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PAL.outline; ctx.lineWidth = 1.5; ctx.stroke();
      if (p.kind === 'missile') { ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.arc(w.x - 3, w.y - z + 1, 2.5, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  for (const b of beams) {
    const a = gridToWorld(b.x, b.y), c = gridToWorld(b.tx, b.ty), al = 1 - b.t / 0.15;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(95,243,255,${al * 0.5})`; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - b.z); ctx.lineTo(c.x, c.y - b.tz); ctx.stroke();
    ctx.strokeStyle = `rgba(230,255,255,${al})`; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ================= NOCHE Y LUCES =================

const glowCache = new Map();
function glowSprite(color) {
  if (!glowCache.has(color)) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color); gr.addColorStop(0.25, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    glowCache.set(color, c);
  }
  return glowCache.get(color);
}

function drawNight(ctx, opts, sh) {
  const night = opts.battle ? 0 : nightFactor();
  if (night <= 0.02) return;
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.fillStyle = `rgba(16,24,72,${night * 0.5})`;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(view.w / 2 + sh.x, view.h / 2 + sh.y);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = night;
  const t = performance.now() / 1000;
  for (const b of opts.buildings) {
    if (!sprOf.get(b) || b.alive === false) continue;
    const a = gridToWorld(b.x, b.y);
    for (const L of sprOf.get(b).meta.lights) {
      if (L.blink && Math.sin(t * 4 + b.id) < 0) continue;
      const r = L.blink ? 16 : 26;
      ctx.drawImage(glowSprite(L.color), a.x + L.x - r, a.y + L.y - r, r * 2, r * 2);
    }
  }
  ctx.restore();
}

/** Edificio bajo el punto de pantalla (usa el tamaño real del sprite). */
export function pickBuilding(list, sx, sy) {
  const w = screenToWorld(sx, sy);
  const sorted = [...list].sort((a, b) => (b.x + b.y + sizeOf(b.type)) - (a.x + a.y + sizeOf(a.type)));
  for (const b of sorted) {
    const s = sizeOf(b.type), top = sprOf.get(b) ? sprOf.get(b).meta.top : -(BUILDINGS[b.type].height || 30);
    const left = gridToWorld(b.x, b.y + s).x, right = gridToWorld(b.x + s, b.y).x;
    const ty = gridToWorld(b.x, b.y).y + top, by = gridToWorld(b.x + s, b.y + s).y;
    if (w.x >= left && w.x <= right && w.y >= ty && w.y <= by) return b;
  }
  return null;
}

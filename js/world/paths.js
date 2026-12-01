// world/paths.js — A* sobre la cuadrícula (tropas y caminos) y caminos automáticos hasta el Cuartel General.
import { CONFIG, BUILDINGS } from '../data.js';
import { PAL } from '../render/palette.js';
import { gridToWorld, TILE_W, TILE_H } from '../render/isometric.js';
import { makeCanvas } from '../render/textures.js';

const N = CONFIG.gridSize;
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

/**
 * A* en una cuadrícula N×N.
 * cost(x, y) -> número (coste de entrar) o Infinity si está bloqueada.
 * isGoal(x, y) -> true al llegar. (tx, ty) guía la heurística. Devuelve [{x,y}...] o null.
 */
export function astar(sx, sy, cost, isGoal, tx, ty, maxNodes = 2500, diagonal = true) {
  sx = Math.floor(sx); sy = Math.floor(sy);
  const idx = (x, y) => y * N + x;
  const gScore = new Float32Array(N * N).fill(Infinity);
  const from = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  const heap = [];
  const push = (node) => {
    heap.push(node);
    let i = heap.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last; let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1; let m = i;
        if (l < heap.length && heap[l].f < heap[m].f) m = l;
        if (r < heap.length && heap[r].f < heap[m].f) m = r;
        if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
      }
    }
    return top;
  };
  if (sx < 0 || sy < 0 || sx >= N || sy >= N) return null;
  gScore[idx(sx, sy)] = 0;
  push({ x: sx, y: sy, f: Math.hypot(tx - sx, ty - sy) });
  let expanded = 0;
  while (heap.length && expanded++ < maxNodes) {
    const cur = pop(), ci = idx(cur.x, cur.y);
    if (closed[ci]) continue;
    closed[ci] = 1;
    if (isGoal(cur.x, cur.y)) {
      const path = [];
      for (let i = ci; i !== -1; i = from[i]) path.push({ x: i % N, y: Math.floor(i / N) });
      return path.reverse();
    }
    for (const [dx, dy, dc] of diagonal ? DIRS : DIRS.slice(0, 4)) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const c = cost(nx, ny);
      if (c === Infinity) continue;
      if (dx && dy && (cost(cur.x + dx, cur.y) === Infinity || cost(cur.x, cur.y + dy) === Infinity)) continue; // sin cortar esquinas
      const ni = idx(nx, ny), ng = gScore[ci] + c * dc;
      if (ng < gScore[ni]) {
        gScore[ni] = ng; from[ni] = ci;
        push({ x: nx, y: ny, f: ng + Math.hypot(tx - nx, ty - ny) });
      }
    }
  }
  return null;
}

/** Mapa de ocupación: id del edificio en cada casilla (0 = libre). */
export function occupancy(buildings) {
  const occ = new Int32Array(N * N);
  for (const b of buildings) {
    if (b.alive === false) continue;
    const s = BUILDINGS[b.type].size;
    for (let x = b.x; x < b.x + s; x++) for (let y = b.y; y < b.y + s; y++) if (x < N && y < N) occ[y * N + x] = b.id;
  }
  return occ;
}

/** Calcula los caminos de cada edificio hasta el Cuartel General. Devuelve Uint8Array (1 = camino). */
export function computeRoads(buildings) {
  const roads = new Uint8Array(N * N);
  const hq = buildings.find((b) => b.type === 'hq');
  if (!hq) return roads;
  const occ = occupancy(buildings);
  const s = BUILDINGS.hq.size;
  const nearHq = (x, y) => x >= hq.x - 1 && x <= hq.x + s && y >= hq.y - 1 && y <= hq.y + s;
  const cost = (x, y) => (occ[y * N + x] ? Infinity : roads[y * N + x] ? 0.4 : 1);
  const sorted = buildings.filter((b) => b !== hq && !BUILDINGS[b.type].decor && b.type !== 'barrier')
    .sort((a, b) => Math.hypot(a.x - hq.x, a.y - hq.y) - Math.hypot(b.x - hq.x, b.y - hq.y));
  for (const b of sorted) {
    const bs = BUILDINGS[b.type].size;
    // Puerta: casilla libre delante del edificio (lado de la cámara)
    const doors = [[b.x + Math.floor(bs / 2), b.y + bs], [b.x + bs, b.y + Math.floor(bs / 2)], [b.x - 1, b.y + Math.floor(bs / 2)], [b.x + Math.floor(bs / 2), b.y - 1]];
    const door = doors.find(([x, y]) => x >= 0 && y >= 0 && x < N && y < N && !occ[y * N + x]);
    if (!door) continue;
    const path = astar(door[0], door[1], cost, nearHq, hq.x + 1, hq.y + 1, 1500, false);
    if (path) path.forEach((p) => { if (!occ[p.y * N + p.x]) roads[p.y * N + p.x] = 1; });
  }
  // Explanada alrededor del Cuartel General
  for (let x = hq.x - 1; x <= hq.x + s; x++) {
    for (let y = hq.y - 1; y <= hq.y + s; y++) if (x >= 0 && y >= 0 && x < N && y < N && !occ[y * N + x]) roads[y * N + x] = 1;
  }
  return roads;
}

/** Dibuja la capa de caminos. asphalt = true a partir del Cuartel General nivel 3. */
export function renderRoads(roads, asphalt) {
  const W = N * TILE_W + 40, H = N * TILE_H + 40;
  const canvas = makeCanvas(W, H);
  const g = canvas.getContext('2d');
  const ox = W / 2, oy = 20;
  g.translate(ox, oy);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const center = (x, y) => gridToWorld(x + 0.5, y + 0.5);
  const segs = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (!roads[y * N + x]) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < N && ny < N && roads[ny * N + nx]) segs.push([center(x, y), center(nx, ny)]);
      }
      segs.push([center(x, y), center(x, y)]);
    }
  }
  const stroke = (w, color, dash = []) => {
    g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash);
    g.beginPath(); for (const [a, b] of segs) { g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } g.stroke();
  };
  if (asphalt) {
    stroke(26, '#3c3f44');
    stroke(22, PAL.asphalt);
    stroke(1.6, '#f2d34b', [6, 8]);
  } else {
    stroke(24, '#8e6a3f');
    stroke(19, PAL.dirt);
    stroke(1.5, 'rgba(110,80,45,0.6)', [3, 5]);
  }
  g.setLineDash([]);
  return { canvas, ox, oy };
}

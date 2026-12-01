// waves.js — Oleadas de invasores que caen del cielo en cápsulas de aterrizaje (escalonadas, con humo,
// impacto, cráter y sacudida). El jefe desciende bajo la sombra de una nave nodriza.
import { CONFIG, BUILDINGS } from './data.js';
import { battle, spawnUnit, isDecor } from './combat-ai.js';
import { spawnParticle, burstParticles, addDecal } from './fx/particles.js';
import { addShake, gridToWorld } from './render/isometric.js';
import { PAL, OUTLINE_W } from './render/palette.js';
import { sfx } from './audio.js';
import { emit } from './utils.js';

const N = CONFIG.gridSize;
const FALL = 1.1;      // segundos de caída de una cápsula
const START_AFTER = 8; // si el jugador no despliega, la primera oleada llega igual

/** Prepara las oleadas del campamento. */
export function initWaves(enemy) {
  battle.waves = enemy.waves.map((w) => ({ ...w, launched: false }));
  battle.waveClock = null;
  battle.pods = [];
  battle.mothership = null;
  battle.waveIndex = 0;
}

/** Casilla libre para aterrizar cerca del centro enemigo. */
function landingSpot() {
  for (let i = 0; i < 40; i++) {
    const x = 7 + Math.random() * (N - 14), y = 7 + Math.random() * (N - 14);
    const tx = Math.floor(x), ty = Math.floor(y);
    if (battle.nav[ty * N + tx]) continue;
    return { x, y };
  }
  return { x: N / 2, y: N / 2 };
}

/** Lanza una oleada: cápsulas escalonadas. */
function launchWave(w) {
  w.launched = true;
  battle.waveIndex++;
  sfx('siren');
  emit('waveIncoming', { index: battle.waveIndex, total: battle.waves.length, boss: !!w.boss });
  if (w.boss) {
    battle.mothership = { t: 0, x: -6, y: N / 2 };
    const p = landingSpot();
    battle.pods.push({ type: 'titan', x: p.x, y: p.y, delay: 2.2, t: 0, big: true });
    return;
  }
  w.units.forEach((type, i) => {
    const p = landingSpot();
    battle.pods.push({ type, x: p.x, y: p.y, delay: 0.4 + i * 0.45, t: 0 });
  });
}

/** Avanza oleadas y cápsulas. */
export function updateWaves(dt, elapsed) {
  if (battle.waveClock === null && (battle.deployed > 0 || elapsed > START_AFTER)) battle.waveClock = 0;
  if (battle.waveClock !== null) {
    battle.waveClock += dt;
    for (const w of battle.waves) if (!w.launched && battle.waveClock >= w.at) launchWave(w);
  }
  if (battle.mothership) { battle.mothership.t += dt; battle.mothership.x += dt * 9; if (battle.mothership.t > 5) battle.mothership = null; }
  for (const p of battle.pods) {
    if (p.delay > 0) { p.delay -= dt; continue; }
    p.t += dt;
    const k = p.t / FALL;
    if (k < 1 && Math.random() < 0.7) spawnParticle('smoke', p.x, p.y, { z: (1 - k) * 380 + 20, size: p.big ? 10 : 5, life: 0.8 });
    if (k >= 1 && !p.landed) land(p);
  }
  battle.pods = battle.pods.filter((p) => !p.landed || p.t < FALL + 0.4);
}

/** Impacto de una cápsula: cráter, polvo, sacudida y el invasor sale rebotando. */
function land(p) {
  p.landed = true;
  addDecal('crater', p.x, p.y, p.big ? 2.2 : 1);
  burstParticles('dust', p.x, p.y, p.big ? 26 : 12, { spread: p.big ? 3 : 1.8, up: 50 });
  burstParticles('debris', p.x, p.y, p.big ? 16 : 5, { up: 120 });
  spawnParticle('flash', p.x, p.y, { z: 8 });
  addShake(p.big ? 12 : 3);
  sfx('podLand');
  const lvl = Math.min(5, 1 + Math.floor(battle.enemy.level / 2));
  const u = spawnUnit(p.type, 'def', p.x, p.y, lvl);
  u.scale = 0.55; u.jump = 26; u.jumpV = 260; u.spawnLock = 0.45;
  if (u.boss) { battle.boss = u; sfx('roar'); }
  if (u.body === 'organic') sfx('roar');
}

/** ¿Quedan invasores por llegar? */
export const wavesPending = () => battle.waves.some((w) => !w.launched) || battle.pods.some((p) => !p.landed);

/** Dibuja las cápsulas que caen (encima de todo) y la sombra de la nave nodriza. */
export function drawPods(ctx) {
  const m = battle.mothership;
  if (m) {
    const p = gridToWorld(m.x, m.y);
    ctx.fillStyle = 'rgba(10,0,20,0.28)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 420, 150, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const pod of battle.pods) {
    if (pod.delay > 0 || pod.landed) continue;
    const k = Math.min(1, pod.t / FALL), w = gridToWorld(pod.x, pod.y), z = (1 - k * k) * 400;
    const s = pod.big ? 2.2 : 1;
    ctx.fillStyle = `rgba(20,20,10,${0.15 + k * 0.3})`;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, (6 + k * 10) * s, (3 + k * 5) * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(w.x, w.y - z); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,170,40,0.85)';
    ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(0, -26 - Math.random() * 10); ctx.lineTo(5, -4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-6, 18); ctx.quadraticCurveTo(0, 26, 6, 18); ctx.lineTo(8, 0); ctx.closePath();
    ctx.fillStyle = pod.big ? '#4b4f58' : PAL.enemy; ctx.fill();
    ctx.strokeStyle = PAL.outline; ctx.lineWidth = OUTLINE_W; ctx.stroke();
    ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.arc(0, 8, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

/** Zona donde no se puede desplegar: 1 casilla alrededor de cada edificio vivo. */
export function rebuildNoDeploy() {
  const g = new Uint8Array(N * N);
  for (const b of battle.buildings) {
    if (!b.alive || isDecor(b)) continue;
    const s = BUILDINGS[b.type].size;
    for (let x = b.x - 1; x <= b.x + s; x++) for (let y = b.y - 1; y <= b.y + s; y++) if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = 1;
  }
  battle.noDeploy = g;
}

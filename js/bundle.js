// js/bundle.js — GENERADO AUTOMÁTICAMENTE por tools/bundle.mjs. No lo edites a mano.
// Es el mismo código que los módulos de js/, unido para funcionar al abrir index.html con doble clic.
(function () {
'use strict';

// ===== utils.js =====
// utils.js — Utilidades generales: matemáticas, eventos, formato, azar con semilla y tweens.
// Nota: los nombres exportados son únicos en todo el proyecto para poder generar js/bundle.js.

/** Limita un valor entre a y b. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Interpolación lineal. */
const lerp = (a, b, t) => a + (b - a) * t;

/** Distancia euclídea entre dos puntos. */
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// ---------- Bus de eventos muy simple ----------
const busListeners = {};

/** Suscribe una función a un evento. */
function on(evt, fn) {
  (busListeners[evt] ||= []).push(fn);
}

/** Lanza un evento con datos opcionales. */
function emit(evt, data) {
  (busListeners[evt] || []).forEach((fn) => fn(data));
}

// ---------- Formato ----------

/** Formatea números grandes: 12500 -> 12.5k */
function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
  return n.toLocaleString('es-ES');
}

/** Formatea segundos como "1h 5m", "3m 20s" o "12s". */
function fmtTime(sec) {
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
function mulberry32(seed) {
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
const randInt = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

/** Elemento aleatorio de un array usando un rng. */
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

// ---------- Tweens (animaciones suaves) ----------
const activeTweens = [];

const Ease = {
  linear: (t) => t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

/** Anima las propiedades numéricas de obj hacia "to" en ms milisegundos. */
function tween(obj, to, ms, ease = Ease.outCubic, done = null) {
  const from = {};
  for (const k in to) from[k] = obj[k];
  activeTweens.push({ obj, from, to, ms, t: 0, ease, done });
}

/** Avanza todos los tweens activos (se llama una vez por frame). */
function updateTweens(dtMs) {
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
const qs = (sel) => document.querySelector(sel);

/** Crea un elemento con clase y HTML opcional. */
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

/** Aclara (amt>0) u oscurece (amt<0) un color hexadecimal #rrggbb. */
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => clamp(Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt)), 0, 255);
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `rgb(${r},${g},${b})`;
}

// ===== data.js =====
// data.js — TODOS los números del juego. Ajusta aquí el balance sin tocar la lógica.
// Las fórmulas están explicadas en docs/DISEÑO.md.

const CONFIG = {
  gridSize: 30,            // la base es una cuadrícula de 30x30
  tileW: 64, tileH: 32,    // tamaño de una casilla isométrica en píxeles (zoom 1)
  saveIntervalMs: 10000,   // guardado automático cada 10 s
  offlineMaxHours: 8,      // producción máxima acumulada estando fuera
  maxBuildingLevel: 5,
  builders: 2,             // obras simultáneas (murallas y decoración no ocupan constructor)
  bufferHours: 8,          // horas de producción que guarda cada edificio antes de llenarse
  readyFraction: 0.02,     // fracción del buffer a partir de la cual se muestra "listo para recoger"
  attackSeconds: 180,      // duración máxima de un ataque (3 min)
  sellRefund: 0.5,         // se devuelve el 50 % del coste al vender
  gemsPerMinute: 1,        // gemas por minuto restante al acelerar
  raidMinMinutes: 20,      // ausencia mínima para recibir ataques simulados
  startResources: { gold: 600, food: 400, wood: 600, gems: 40 },
};

/** Multiplicadores de escalado por nivel. */
const SCALE = {
  cost: 1.6,        // coste de mejora   = base × 1.6^(nivel−1)
  production: 1.4,  // producción/hora   = base × 1.4^(nivel−1)
  hp: 1.35,         // vida de edificios = base × 1.35^(nivel−1)
  damage: 1.25,     // daño de tropas/torres = base × 1.25^(nivel−1)
  troopHp: 1.2,     // vida de tropas    = base × 1.2^(nivel−1)
  time: 2.2,        // tiempo de obra    = base × 2.2^(nivel−1)
  capacity: 1.5,    // capacidad almacén = base × 1.5^(nivel−1)
  army: 1.3,        // capacidad cuartel = base × 1.3^(nivel−1)
  xp: 1.45,         // XP para subir     = 100 × 1.45^(nivel−1)
};

const RESOURCES = {
  gold: { name: 'Oro', icon: '🪙', color: '#f5c542' },
  food: { name: 'Comida', icon: '🍖', color: '#e8734a' },
  wood: { name: 'Madera', icon: '🪵', color: '#a0703c' },
  gems: { name: 'Gemas', icon: '💎', color: '#4fc3f7' },
};

const BUILD_CATEGORIES = [
  { id: 'base', name: 'Principal' },
  { id: 'recursos', name: 'Recursos' },
  { id: 'ejercito', name: 'Ejército' },
  { id: 'defensa', name: 'Defensa' },
  { id: 'decor', name: 'Decoración' },
];

/**
 * Edificios. maxCount[i] = cuántos se pueden tener con Ayuntamiento nivel i+1.
 * time = segundos de construcción a nivel 1. height = altura visual en píxeles.
 */
const BUILDINGS = {
  townhall: {
    name: 'Ayuntamiento', icon: '🏰', category: 'base', size: 3, height: 52,
    color: '#e07a5f', roof: '#c1543a', cost: { gold: 400, wood: 400 }, time: 40,
    hp: 1600, capacity: 1000, xp: 40, reqLevel: 1, maxCount: [1, 1, 1, 1, 1],
    reqPlayerLevelByTH: [1, 2, 4, 6, 9], // nivel de jugador necesario para cada nivel de Ayuntamiento
    desc: 'Corazón de tu fortaleza. Su nivel limita el nivel del resto de edificios.',
  },
  farm: {
    name: 'Granja', icon: '🌾', category: 'recursos', size: 2, height: 22,
    color: '#f2cc60', roof: '#d9a62e', cost: { gold: 60, wood: 40 }, time: 10,
    hp: 400, produces: 'food', rate: 300, xp: 8, reqLevel: 1, maxCount: [2, 3, 4, 5, 6],
    desc: 'Cultiva comida para entrenar tropas.',
  },
  mine: {
    name: 'Mina', icon: '⛏️', category: 'recursos', size: 2, height: 26,
    color: '#a7adb5', roof: '#7c848e', cost: { food: 60, wood: 60 }, time: 15,
    hp: 400, produces: 'gold', rate: 240, xp: 8, reqLevel: 1, maxCount: [2, 3, 4, 5, 6],
    desc: 'Extrae oro de las colinas.',
  },
  sawmill: {
    name: 'Aserradero', icon: '🪓', category: 'recursos', size: 2, height: 24,
    color: '#b98352', roof: '#8a5a30', cost: { gold: 60, food: 40 }, time: 12,
    hp: 400, produces: 'wood', rate: 270, xp: 8, reqLevel: 1, maxCount: [2, 3, 4, 5, 6],
    desc: 'Corta madera del bosque cercano.',
  },
  storage: {
    name: 'Almacén', icon: '📦', category: 'recursos', size: 2, height: 30,
    color: '#9b7fc9', roof: '#7254a8', cost: { gold: 150, wood: 200 }, time: 20,
    hp: 600, capacity: 1500, xp: 12, reqLevel: 2, maxCount: [1, 2, 2, 3, 4],
    desc: 'Aumenta la capacidad máxima de oro, comida y madera.',
  },
  barracks: {
    name: 'Cuartel', icon: '⚔️', category: 'ejercito', size: 3, height: 32,
    color: '#6fa84a', roof: '#4c7f2c', cost: { gold: 200, wood: 150 }, time: 20,
    hp: 800, armyCap: 15, xp: 15, reqLevel: 1, maxCount: [1, 1, 2, 2, 3],
    desc: 'Entrena tropas. Cada cuartel suma capacidad de ejército y velocidad de entrenamiento.',
  },
  tower: {
    name: 'Torre defensiva', icon: '🏹', category: 'defensa', size: 2, height: 64,
    color: '#7d8ca3', roof: '#55657d', cost: { gold: 250, wood: 150 }, time: 25,
    hp: 700, damage: 20, range: 6, fireRate: 1.0, defense: true, xp: 15, reqLevel: 2,
    maxCount: [1, 2, 3, 4, 5], desc: 'Dispara flechas a la tropa enemiga más cercana.',
  },
  wall: {
    name: 'Muralla', icon: '', category: 'defensa', size: 1, height: 16,
    color: '#9e9e9e', roof: '#c4c4c4', cost: { gold: 15 }, time: 2, noBuilder: true, repeat: true,
    hp: 500, xp: 1, reqLevel: 2, maxCount: [10, 25, 40, 55, 70],
    desc: 'Frena a las tropas enemigas. Los Gigantes las derriban con facilidad.',
  },
  tree: {
    name: 'Árbol', icon: '', category: 'decor', size: 1, decor: 'tree', cost: { gold: 20 }, time: 1,
    noBuilder: true, repeat: true, hp: 50, xp: 3, reqLevel: 1, maxCount: [15, 20, 25, 30, 40],
    desc: 'Decoración. Da un pequeño bono de XP al colocarlo.',
  },
  flowers: {
    name: 'Flores', icon: '', category: 'decor', size: 1, decor: 'flowers', cost: { food: 15 }, time: 1,
    noBuilder: true, repeat: true, hp: 50, xp: 2, reqLevel: 1, maxCount: [15, 20, 25, 30, 40],
    desc: 'Decoración colorida. Da un pequeño bono de XP.',
  },
  fountain: {
    name: 'Fuente', icon: '⛲', category: 'decor', size: 2, height: 14, decor: 'fountain',
    color: '#b0bec5', roof: '#81d4fa', cost: { gold: 300 }, time: 5, noBuilder: true,
    hp: 50, xp: 20, reqLevel: 4, maxCount: [1, 1, 2, 2, 3],
    desc: 'Una fuente elegante. Gran bono de XP al colocarla.',
  },
};

/**
 * Tropas. bonus = multiplicador de daño contra un tipo de tropa, 'wall' o 'building'.
 * Piedra-papel-tijera: Guerrero > Arquero > Mago > Guerrero; el Gigante es el tanque anti-muros.
 */
const TROOPS = {
  warrior: {
    name: 'Guerrero', icon: '🗡️', cost: { food: 30 }, timeSec: 6, hp: 110, damage: 14,
    range: 0.7, speed: 1.3, attackRate: 1.0, housing: 1, reqBarracks: 1,
    bonus: { archer: 1.6, giant: 1.2 }, desc: 'Equilibrado. Fuerte contra Arqueros.',
  },
  archer: {
    name: 'Arquero', icon: '🏹', cost: { food: 35, gold: 15 }, timeSec: 8, hp: 50, damage: 11,
    range: 4, speed: 1.4, attackRate: 1.0, housing: 1, reqBarracks: 1,
    bonus: { mage: 1.6, giant: 1.3 }, desc: 'Ataca a distancia, pero es frágil. Fuerte contra Magos y Gigantes.',
  },
  giant: {
    name: 'Gigante', icon: '🗿', cost: { food: 120, gold: 40 }, timeSec: 15, hp: 600, damage: 20,
    range: 0.8, speed: 0.7, attackRate: 0.7, housing: 4, reqBarracks: 2, prefersDefense: true,
    bonus: { wall: 3, building: 1.3 }, desc: 'Tanque lento. Derriba murallas y va directo a las defensas.',
  },
  mage: {
    name: 'Mago', icon: '🧙', cost: { food: 90, gold: 80 }, timeSec: 20, hp: 75, damage: 26,
    range: 3, splash: 1.3, speed: 1.1, attackRate: 0.8, housing: 3, reqBarracks: 3,
    bonus: { warrior: 1.6 }, desc: 'Daño en área, caro. Fuerte contra grupos de Guerreros.',
  },
};

/** Misiones/logros. stat: clave de estadística ('count:tipo' cuenta edificios). */
const MISSIONS = [
  { id: 'm1', name: 'Primera cosecha', desc: 'Construye 1 Granja', stat: 'count:farm', target: 1, gems: 5 },
  { id: 'm2', name: 'Manos a la obra', desc: 'Termina 5 construcciones', stat: 'built', target: 5, gems: 5 },
  { id: 'm3', name: 'Bolsillos llenos', desc: 'Recoge 1.000 de oro', stat: 'collected_gold', target: 1000, gems: 8 },
  { id: 'm4', name: 'Despensa repleta', desc: 'Recoge 2.000 de comida', stat: 'collected_food', target: 2000, gems: 8 },
  { id: 'm5', name: 'Reclutamiento', desc: 'Entrena 10 tropas', stat: 'trained', target: 10, gems: 8 },
  { id: 'm6', name: 'Bautismo de fuego', desc: 'Gana tu primer ataque', stat: 'wins', target: 1, gems: 10 },
  { id: 'm7', name: 'Perfección', desc: 'Consigue 3 estrellas en un ataque', stat: 'perfect', target: 1, gems: 15 },
  { id: 'm8', name: 'Jardinero real', desc: 'Coloca 5 decoraciones', stat: 'decor', target: 5, gems: 5 },
  { id: 'm9', name: 'Mejor que nunca', desc: 'Mejora edificios 5 veces', stat: 'upgrades', target: 5, gems: 10 },
  { id: 'm10', name: 'Inexpugnable', desc: 'Ten 2 Torres defensivas', stat: 'count:tower', target: 2, gems: 10 },
  { id: 'm11', name: 'Ciudad próspera', desc: 'Sube el Ayuntamiento a nivel 3', stat: 'th', target: 3, gems: 20 },
  { id: 'm12', name: 'Veterano', desc: 'Alcanza el nivel 5 de jugador', stat: 'level', target: 5, gems: 15 },
  { id: 'm13', name: 'Demoledor', desc: 'Destruye 50 edificios enemigos', stat: 'destroyed', target: 50, gems: 15 },
  { id: 'm14', name: 'Señor de la guerra', desc: 'Gana 10 ataques', stat: 'wins', target: 10, gems: 25 },
];

/** Tutorial de 5 pasos: avanza cuando statValue(stat) >= target. */
const TUTORIAL_STEPS = [
  { title: '¡Bienvenido a Fortaleza Viva!', text: 'Tu pueblo necesita comida. Pulsa <b>Construir</b> y coloca una <b>Granja</b>.', stat: 'count:farm', target: 1, highlight: 'btnBuild' },
  { title: 'Recoge recursos', text: 'Cuando un edificio muestra una burbuja, tócalo para recoger lo producido. ¡Prueba con la Mina!', stat: 'collects', target: 1, highlight: null },
  { title: 'Prepara un ejército', text: 'Construye un <b>Cuartel</b> (puedes acelerarlo con gemas tocándolo).', stat: 'count:barracks', target: 1, highlight: 'btnBuild' },
  { title: 'Entrena tropas', text: 'Abre <b>Ejército</b> y entrena al menos <b>3 tropas</b>.', stat: 'trained', target: 3, highlight: 'btnArmy' },
  { title: '¡Al ataque!', text: 'Pulsa <b>Atacar</b>, elige una base y toca el mapa para desplegar tus tropas.', stat: 'attacks', target: 1, highlight: 'btnAttack' },
];

/** Nombres inventados para el ranking y los atacantes. */
const FAKE_NAMES = [
  'Barón Pimentón', 'Duquesa Rábano', 'Sir Bigotes', 'Capitana Nube', 'El Gran Quesote',
  'Lady Ciruela', 'Conde Calcetín', 'Maese Turrón', 'Reina Pepinilla', 'Fray Tostada',
  'Doña Brújula', 'Caballero Mostaza', 'Marquesa Bellota', 'Vizconde Grillo', 'Abuela Tormenta',
];

const ENEMY_PREFIX = ['Fuerte', 'Castillo', 'Bastión', 'Torreón', 'Villa', 'Ciudadela'];
const ENEMY_SUFFIX = [
  'del Nabo Feroz', 'Pantuflas', 'de los Grillos', 'Ventolera', 'del Queso Azul',
  'Bigotón', 'de la Niebla', 'Cascarrabias', 'del Búho Gruñón', 'Pimienta',
];

// ================= FÓRMULAS DE BALANCE =================

/** Coste para llevar un edificio al nivel indicado: base × 1.6^(nivel−1). */
function scaledCost(type, level) {
  const out = {};
  for (const [r, v] of Object.entries(BUILDINGS[type].cost)) {
    out[r] = Math.round(v * Math.pow(SCALE.cost, level - 1));
  }
  return out;
}

/** Producción por hora: base × 1.4^(nivel−1). */
const productionPerHour = (type, level) =>
  Math.round(BUILDINGS[type].rate * Math.pow(SCALE.production, level - 1));

/** Tiempo de construcción/mejora en ms para alcanzar ese nivel. */
const buildTimeMs = (type, level) =>
  Math.round(BUILDINGS[type].time * 1000 * Math.pow(SCALE.time, level - 1));

/** Vida de un edificio a un nivel. */
const buildingHp = (type, level) =>
  Math.round(BUILDINGS[type].hp * Math.pow(SCALE.hp, level - 1));

/** Capacidad de recursos que aporta un edificio con "capacity". */
const buildingCapacity = (type, level) =>
  Math.round(BUILDINGS[type].capacity * Math.pow(SCALE.capacity, level - 1));

/** Capacidad de ejército de un cuartel. */
const barracksArmyCap = (level) =>
  Math.round(BUILDINGS.barracks.armyCap * Math.pow(SCALE.army, level - 1));

/** Estadísticas de la torre a un nivel. */
function towerStats(level) {
  const t = BUILDINGS.tower;
  return { damage: t.damage * Math.pow(SCALE.damage, level - 1), range: t.range, fireRate: t.fireRate };
}

/** Estadísticas de una tropa a un nivel (nivel = nivel máximo de cuartel). */
function troopStats(type, level) {
  const t = TROOPS[type];
  return {
    ...t,
    hp: Math.round(t.hp * Math.pow(SCALE.troopHp, level - 1)),
    damage: t.damage * Math.pow(SCALE.damage, level - 1),
  };
}

/** XP necesaria para pasar del nivel n al n+1. */
const xpForLevel = (n) => Math.round(100 * Math.pow(SCALE.xp, n - 1));

/** Gemas necesarias para terminar algo que tarda ms milisegundos. */
const gemsForMs = (ms) => (ms <= 0 ? 0 : Math.max(1, Math.ceil((ms / 60000) * CONFIG.gemsPerMinute)));

/** Máximo de edificios de un tipo según el nivel de Ayuntamiento. */
const maxCountFor = (type, thLvl) => BUILDINGS[type].maxCount[Math.min(thLvl, 5) - 1];

// ===== audio.js =====
// audio.js — Efectos de sonido sintetizados con Web Audio API (sin archivos externos).

let actx = null;
let soundOn = true;
const lastPlayed = {}; // evita saturar con sonidos repetidos (flechas, golpes...)

/** Activa/desactiva el sonido. */
function setSoundEnabled(v) {
  soundOn = !!v;
}

/** El navegador exige un gesto del usuario para iniciar el audio. */
function unlockAudio() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
  }
  if (actx.state === 'suspended') actx.resume();
}

/** Tono simple con envolvente. */
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  const t = actx.currentTime + delay;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(actx.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Ruido filtrado (golpes, explosiones, martillazos). */
function noise(dur, vol = 0.2, filterFreq = 1200, delay = 0) {
  const t = actx.currentTime + delay;
  const len = Math.floor(actx.sampleRate * dur);
  const buf = actx.createBuffer(1, len, actx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = actx.createBufferSource();
  src.buffer = buf;
  const f = actx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filterFreq;
  const g = actx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(actx.destination);
  src.start(t);
}

/** Secuencia de notas (arpegio). */
const arp = (notes, step, type = 'triangle', vol = 0.1) =>
  notes.forEach((n, i) => tone(n, step * 1.6, type, vol, null, i * step));

const SFX = {
  click: () => tone(660, 0.06, 'square', 0.04),
  coin: () => { tone(988, 0.08, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, null, 0.07); },
  build: () => { noise(0.1, 0.25, 900); noise(0.1, 0.2, 900, 0.15); },
  complete: () => arp([523, 659, 784, 1047], 0.08),
  levelup: () => arp([523, 659, 784, 1047, 1319, 1568], 0.09, 'square', 0.07),
  error: () => tone(170, 0.2, 'sawtooth', 0.06, 110),
  train: () => tone(440, 0.1, 'triangle', 0.07, 660),
  deploy: () => tone(330, 0.07, 'square', 0.04, 220),
  hit: () => noise(0.06, 0.12, 2500),
  arrow: () => tone(1400, 0.08, 'triangle', 0.03, 500),
  magic: () => tone(500, 0.25, 'sine', 0.06, 1500),
  boom: () => { noise(0.45, 0.35, 500); tone(110, 0.35, 'sine', 0.15, 40); },
  victory: () => arp([392, 523, 659, 784, 659, 1047], 0.12, 'square', 0.07),
  defeat: () => arp([440, 392, 330, 262], 0.18, 'triangle', 0.08),
};

/** Reproduce un efecto de sonido por nombre. */
function sfx(name) {
  if (!soundOn || !actx || !SFX[name]) return;
  const now = performance.now();
  if (now - (lastPlayed[name] || 0) < 60) return;
  lastPlayed[name] = now;
  try {
    SFX[name]();
  } catch (e) {
    /* el audio nunca debe romper el juego */
  }
}

// ===== state.js =====
// state.js — Estado global de la partida, consultas comunes y guardado/carga en localStorage.



const SAVE_KEY = 'fortalezaViva.save.v1';

/** Estado persistente (se guarda). Se reemplaza su contenido, nunca la referencia. */
const state = {};

/** Estado de sesión (no se guarda): modo de juego, selección, edificio fantasma... */
const session = {
  mode: 'home',        // 'home' | 'place' | 'move' | 'battle'
  selectedId: null,
  ghost: null,         // { type, x, y, moveId? } mientras se coloca o mueve
  attackTab: 'rivals', // pestaña activa del menú de ataque
};

/** Partida nueva sin edificios. */
function freshState() {
  const now = Date.now();
  return {
    version: 1,
    createdAt: now,
    lastSave: now,
    player: { level: 1, xp: 0, trophies: 0 },
    res: { ...CONFIG.startResources },
    buildings: [],
    nextId: 1,
    army: { warrior: 0, archer: 0, giant: 0, mage: 0 },
    trainQueue: [],
    stats: {
      built: 0, upgrades: 0, decor: 0, collects: 0, collected_gold: 0, collected_food: 0,
      collected_wood: 0, trained: 0, attacks: 0, wins: 0, perfect: 0, destroyed: 0,
    },
    claimed: {},
    tutorial: { step: 0, done: false },
    campaign: 1,
    enemySeed: Math.floor(Math.random() * 1e9),
    settings: { sound: true },
  };
}

/** Sustituye el contenido de "state" por el de obj. */
function replaceState(obj) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, obj);
}

/** Añade un edificio ya terminado (para la base inicial). */
function addBuildingRaw(type, x, y, level = 1) {
  const b = { id: state.nextId++, type, x, y, level, stored: 0, build: null };
  state.buildings.push(b);
  return b;
}

/** Crea una partida nueva con la base inicial. */
function newGame() {
  replaceState(freshState());
  const c = Math.floor(CONFIG.gridSize / 2) - 1;
  addBuildingRaw('townhall', c, c);
  addBuildingRaw('mine', c - 4, c + 2).stored = 150;
  const trees = [[4, 6], [6, 23], [23, 4], [24, 21], [3, 15], [18, 25], [10, 3], [26, 12], [8, 9], [21, 9]];
  trees.forEach(([x, y]) => addBuildingRaw('tree', x, y));
  [[c + 4, c - 1], [c + 4, c + 3], [c - 1, c + 4]].forEach(([x, y]) => addBuildingRaw('flowers', x, y));
}

// ================= GUARDADO =================

/** Guarda la partida en localStorage. */
function saveGame() {
  if (!state.player) return;
  state.lastSave = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('No se pudo guardar la partida:', e);
  }
}

/** Comprueba que un objeto parece una partida válida. */
function validSave(d) {
  return d && typeof d === 'object' && Array.isArray(d.buildings) && d.res && d.player
    && d.buildings.every((b) => BUILDINGS[b.type] && Number.isFinite(b.x) && Number.isFinite(b.y));
}

/** Completa campos que falten (partidas de versiones antiguas). */
function migrate(d) {
  const base = freshState();
  return {
    ...base, ...d,
    player: { ...base.player, ...d.player },
    res: { ...base.res, ...d.res },
    army: { ...base.army, ...d.army },
    stats: { ...base.stats, ...d.stats },
    settings: { ...base.settings, ...d.settings },
    tutorial: { ...base.tutorial, ...d.tutorial },
    trainQueue: Array.isArray(d.trainQueue) ? d.trainQueue : [],
    claimed: d.claimed || {},
  };
}

/** Carga la partida. Devuelve los ms transcurridos desde el último guardado, o null si no hay. */
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!validSave(data)) return null;
    replaceState(migrate(data));
    return Math.max(0, Date.now() - (data.lastSave || Date.now()));
  } catch (e) {
    console.warn('Partida guardada dañada, se empieza de cero.', e);
    return null;
  }
}

/** Devuelve la partida como texto JSON. */
const exportSave = () => JSON.stringify(state, null, 2);

/** Reemplaza la partida por la contenida en un JSON (lanza error si no es válida). */
function importSave(text) {
  const d = JSON.parse(text);
  if (!validSave(d)) throw new Error('El archivo no es una partida de Fortaleza Viva.');
  replaceState(migrate(d));
  saveGame();
}

/** Borra la partida guardada. */
const wipeSave = () => localStorage.removeItem(SAVE_KEY);

// ================= CONSULTAS =================

/** Nivel del Ayuntamiento (mínimo 1). */
function thLevel() {
  const th = state.buildings.find((b) => b.type === 'townhall');
  return th ? Math.max(1, th.level) : 1;
}

/** Número de edificios de un tipo (incluidos los que están en obras). */
const countType = (type) => state.buildings.filter((b) => b.type === type).length;

/** Edificios de un tipo ya terminados (nivel ≥ 1). */
const completedOf = (type) => state.buildings.filter((b) => b.type === type && b.level > 0);

/** Capacidad máxima de un recurso (suma del Ayuntamiento y los Almacenes). */
function capacity(res) {
  if (res === 'gems') return Infinity;
  return state.buildings
    .filter((b) => b.level > 0 && BUILDINGS[b.type].capacity)
    .reduce((sum, b) => sum + buildingCapacity(b.type, b.level), 0);
}

/** ¿Hay recursos suficientes para pagar "cost"? */
const canAfford = (cost) => Object.entries(cost).every(([r, v]) => (state.res[r] || 0) >= v);

/** Paga un coste. Devuelve false si no alcanza. */
function pay(cost) {
  if (!canAfford(cost)) return false;
  for (const [r, v] of Object.entries(cost)) state.res[r] -= v;
  emit('res');
  return true;
}

/** Suma recursos respetando la capacidad. Devuelve lo que realmente se añadió. */
function addRes(r, amount) {
  const before = state.res[r] || 0;
  const after = Math.max(before, Math.min(capacity(r), before + amount));
  state.res[r] = after;
  emit('res');
  return after - before;
}

/** Suma XP y gestiona la subida de nivel (cada nivel da gemas). */
function addXp(n) {
  const p = state.player;
  p.xp += Math.round(n);
  while (p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    state.res.gems += 3;
    emit('levelup', p.level);
  }
  emit('xp');
}

/** Incrementa una estadística. */
function incStat(key, n = 1) {
  state.stats[key] = (state.stats[key] || 0) + n;
  emit('stats');
}

/** Valor de una estadística para misiones y tutorial. */
function statValue(key) {
  if (key.startsWith('count:')) return countType(key.slice(6));
  if (key === 'th') return thLevel();
  if (key === 'level') return state.player.level;
  return state.stats[key] || 0;
}

/** Espacio de ejército ocupado (tropas listas + en cola). */
function armyHousing() {
  let h = 0;
  for (const [t, n] of Object.entries(state.army)) h += TROOPS[t].housing * n;
  for (const q of state.trainQueue) h += TROOPS[q.type].housing;
  return h;
}

/** Capacidad total de ejército (suma de cuarteles terminados). */
const armyCapacity = () => completedOf('barracks').reduce((s, b) => s + barracksArmyCap(b.level), 0);

/** Nivel del mejor cuartel (define el nivel de las tropas). */
const maxBarracksLevel = () => completedOf('barracks').reduce((m, b) => Math.max(m, b.level), 0);

/** Número total de tropas listas. */
const armyCount = () => Object.values(state.army).reduce((a, b) => a + b, 0);

// ===== map.js =====
// map.js — Cuadrícula isométrica, cámara, conversión de coordenadas y reglas de colocación.



const TILE_W = CONFIG.tileW;
const TILE_H = CONFIG.tileH;

/** Tamaño del lienzo en píxeles CSS. */
const view = { w: 800, h: 600, dpr: 1 };

/** Cámara: (x, y) es el punto del mundo que queda en el centro de la pantalla. */
const camera = { x: 0, y: (CONFIG.gridSize * TILE_H) / 2, zoom: 1 };

/** Esquina superior (en el mundo) de la casilla (gx, gy). Acepta decimales. */
function gridToWorld(gx, gy) {
  return { x: ((gx - gy) * TILE_W) / 2, y: ((gx + gy) * TILE_H) / 2 };
}

/** Inversa de gridToWorld. */
function worldToGrid(wx, wy) {
  const a = wx / (TILE_W / 2);
  const b = wy / (TILE_H / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

/** Pantalla -> mundo. */
function screenToWorld(sx, sy) {
  return {
    x: (sx - view.w / 2) / camera.zoom + camera.x,
    y: (sy - view.h / 2) / camera.zoom + camera.y,
  };
}

/** Mundo -> pantalla. */
function worldToScreen(wx, wy) {
  return {
    x: (wx - camera.x) * camera.zoom + view.w / 2,
    y: (wy - camera.y) * camera.zoom + view.h / 2,
  };
}

/** Pantalla -> casilla (con decimales). */
function screenToGrid(sx, sy) {
  const w = screenToWorld(sx, sy);
  return worldToGrid(w.x, w.y);
}

/** Centro de una casilla/edificio en pantalla. */
function gridToScreen(gx, gy) {
  const w = gridToWorld(gx, gy);
  return worldToScreen(w.x, w.y);
}

const sizeOf = (type) => BUILDINGS[type].size;

/** ¿Cabe un edificio de tamaño s con origen en (x, y) dentro del mapa? */
const inBounds = (x, y, s) => x >= 0 && y >= 0 && x + s <= CONFIG.gridSize && y + s <= CONFIG.gridSize;

/** ¿Se solapan dos rectángulos de casillas? */
function rectOverlap(ax, ay, as, bx, by, bs) {
  return ax < bx + bs && bx < ax + as && ay < by + bs && by < ay + as;
}

/** ¿Se puede colocar "type" en (x, y)? ignoreId permite mover un edificio sobre sí mismo. */
function canPlace(list, type, x, y, ignoreId = null) {
  const s = sizeOf(type);
  if (!inBounds(x, y, s)) return false;
  return !list.some((b) => b.id !== ignoreId && b.alive !== false
    && rectOverlap(x, y, s, b.x, b.y, sizeOf(b.type)));
}

/** Busca un hueco libre empezando en (cx, cy) y avanzando en espiral. */
function findFreeSpot(list, type, cx, cy) {
  const s = sizeOf(type);
  const sx = Math.round(cx - s / 2), sy = Math.round(cy - s / 2);
  for (let r = 0; r < CONFIG.gridSize; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (canPlace(list, type, sx + dx, sy + dy)) return { x: sx + dx, y: sy + dy };
      }
    }
  }
  return null;
}

/** Casilla (entera) que hay en el centro de la pantalla. */
function centerTile() {
  const g = worldToGrid(camera.x, camera.y);
  return { x: Math.floor(g.x), y: Math.floor(g.y) };
}

/** Centra la cámara en una casilla. */
function centerOn(gx, gy) {
  const w = gridToWorld(gx, gy);
  camera.x = w.x;
  camera.y = w.y;
}

/** Mantiene la cámara dentro de límites razonables. */
function clampCamera() {
  const n = CONFIG.gridSize;
  camera.zoom = clamp(camera.zoom, 0.35, 2.2);
  camera.x = clamp(camera.x, (-n * TILE_W) / 2, (n * TILE_W) / 2);
  camera.y = clamp(camera.y, 0, n * TILE_H);
}

/** Ajusta el canvas al tamaño de la ventana teniendo en cuenta la densidad de píxeles. */
function resizeView(canvas) {
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.floor(view.w * view.dpr);
  canvas.height = Math.floor(view.h * view.dpr);
  canvas.style.width = view.w + 'px';
  canvas.style.height = view.h + 'px';
}

/** Zoom inicial cómodo según el tamaño de pantalla. */
function defaultZoom() {
  return clamp(Math.min(view.w / 1000, view.h / 600), 0.45, 1.1);
}

// ===== buildings.js =====
// buildings.js — Construcción, mejoras, venta, producción, recolección y entrenamiento de tropas.





/** Obras en curso que ocupan constructor. */
const buildersBusy = () =>
  state.buildings.filter((b) => b.build && !BUILDINGS[b.type].noBuilder).length;

/** Busca un edificio por id. */
const getBuilding = (id) => state.buildings.find((b) => b.id === id) || null;

// ================= CONSTRUIR =================

/** Devuelve un mensaje de error si no se puede construir "type", o null si se puede. */
function checkBuild(type) {
  const d = BUILDINGS[type];
  if (state.player.level < d.reqLevel) return `Requiere nivel de jugador ${d.reqLevel}`;
  if (countType(type) >= maxCountFor(type, thLevel())) return 'Máximo alcanzado: mejora el Ayuntamiento';
  if (!d.noBuilder && buildersBusy() >= CONFIG.builders) return 'Todos los constructores están ocupados';
  if (!canAfford(scaledCost(type, 1))) return 'Recursos insuficientes';
  return null;
}

/** Coloca un edificio nuevo en (x, y). Devuelve error o null. */
function placeNew(type, x, y) {
  const err = checkBuild(type);
  if (err) return err;
  if (!canPlace(state.buildings, type, x, y)) return 'No hay espacio ahí';
  pay(scaledCost(type, 1));
  const now = Date.now();
  const b = {
    id: state.nextId++, type, x, y, level: 0, stored: 0,
    build: { start: now, end: now + buildTimeMs(type, 1), toLevel: 1 },
  };
  state.buildings.push(b);
  emit('buildings');
  return null;
}

// ================= MEJORAR =================

/** Error que impide mejorar b, o null. */
function checkUpgrade(b) {
  const d = BUILDINGS[b.type];
  if (d.decor) return 'Las decoraciones no se mejoran';
  if (b.build) return 'Ya está en obras';
  if (b.level >= CONFIG.maxBuildingLevel) return 'Nivel máximo alcanzado';
  if (b.type === 'townhall') {
    const need = d.reqPlayerLevelByTH[b.level];
    if (state.player.level < need) return `Requiere nivel de jugador ${need}`;
  } else if (b.level >= thLevel()) {
    return 'Mejora antes el Ayuntamiento';
  }
  if (!d.noBuilder && buildersBusy() >= CONFIG.builders) return 'Todos los constructores están ocupados';
  if (!canAfford(scaledCost(b.type, b.level + 1))) return 'Recursos insuficientes';
  return null;
}

/** Empieza la mejora de b. Devuelve error o null. */
function startUpgrade(b) {
  const err = checkUpgrade(b);
  if (err) return err;
  pay(scaledCost(b.type, b.level + 1));
  const now = Date.now();
  b.build = { start: now, end: now + buildTimeMs(b.type, b.level + 1), toLevel: b.level + 1 };
  emit('buildings');
  return null;
}

/** Termina una obra (construcción o mejora). */
function completeBuild(b) {
  const isNew = b.level === 0;
  const d = BUILDINGS[b.type];
  b.level = b.build.toLevel;
  b.build = null;
  addXp(d.xp * b.level);
  if (isNew) {
    incStat('built');
    if (d.decor) incStat('decor');
  } else {
    incStat('upgrades');
  }
  emit('buildComplete', b);
  emit('buildings');
}

/** Gemas para terminar ya la obra de b. */
const speedUpCost = (b) => (b.build ? gemsForMs(b.build.end - Date.now()) : 0);

/** Termina la obra pagando gemas. */
function speedUp(b) {
  const cost = speedUpCost(b);
  if (!b.build) return 'No hay obra que acelerar';
  if (state.res.gems < cost) return 'Gemas insuficientes';
  state.res.gems -= cost;
  completeBuild(b);
  emit('res');
  return null;
}

// ================= VENDER / MOVER =================

/** Recursos que se devuelven al vender b. */
function sellValue(b) {
  const lvl = Math.max(1, b.build ? b.build.toLevel : b.level);
  const out = {};
  for (const [r, v] of Object.entries(scaledCost(b.type, lvl))) out[r] = Math.floor(v * CONFIG.sellRefund);
  return out;
}

/** Vende (elimina) un edificio. */
function sellBuilding(b) {
  if (b.type === 'townhall') return 'No puedes vender el Ayuntamiento';
  for (const [r, v] of Object.entries(sellValue(b))) addRes(r, v);
  state.buildings = state.buildings.filter((x) => x.id !== b.id);
  if (session.selectedId === b.id) session.selectedId = null;
  emit('buildings');
  return null;
}

/** Mueve un edificio a (x, y). */
function moveBuilding(b, x, y) {
  if (!canPlace(state.buildings, b.type, x, y, b.id)) return 'No hay espacio ahí';
  b.x = x;
  b.y = y;
  emit('buildings');
  return null;
}

// ================= PRODUCCIÓN =================

/** Máximo que puede acumular un productor. */
const bufferMax = (b) => productionPerHour(b.type, b.level) * CONFIG.bufferHours;

/** ¿Tiene b recursos suficientes para mostrar la burbuja de recoger? */
function readyToCollect(b) {
  const d = BUILDINGS[b.type];
  if (!d.produces || b.level < 1) return false;
  return b.stored >= Math.max(1, bufferMax(b) * CONFIG.readyFraction);
}

/** Recoge lo producido por b. Devuelve la cantidad recogida. */
function collect(b) {
  const d = BUILDINGS[b.type];
  if (!d.produces || b.stored < 1) return 0;
  const got = addRes(d.produces, Math.floor(b.stored));
  if (got <= 0) {
    emit('toast', '¡Almacenes llenos! Construye o mejora un Almacén.');
    return 0;
  }
  b.stored -= got;
  incStat('collects');
  incStat('collected_' + d.produces, got);
  addXp(Math.max(1, Math.round(got / 40)));
  emit('collected', { b, res: d.produces, amount: got });
  return got;
}

/** Avanza la economía dtMs milisegundos: obras, producción y entrenamiento. */
function tickEconomy(dtMs) {
  const now = Date.now();
  for (const b of state.buildings) {
    if (b.build && now >= b.build.end) completeBuild(b);
    const d = BUILDINGS[b.type];
    if (d.produces && b.level > 0) {
      const rate = productionPerHour(b.type, b.level);
      b.stored = Math.min(bufferMax(b), b.stored + (rate * dtMs) / 3600000);
    }
  }
  tickTraining(dtMs);
}

// ================= ENTRENAMIENTO =================

/** Velocidad de entrenamiento: cada cuartel terminado entrena en paralelo. */
const trainingSpeed = () => completedOf('barracks').length;

/** Error que impide entrenar "type", o null. */
function checkTrain(type) {
  const t = TROOPS[type];
  if (!trainingSpeed()) return 'Necesitas un Cuartel terminado';
  if (maxBarracksLevel() < t.reqBarracks) return `Requiere Cuartel nivel ${t.reqBarracks}`;
  if (armyHousing() + t.housing > armyCapacity()) return 'Ejército completo';
  if (!canAfford(t.cost)) return 'Recursos insuficientes';
  return null;
}

/** Añade una tropa a la cola. */
function trainTroop(type) {
  const err = checkTrain(type);
  if (err) return err;
  pay(TROOPS[type].cost);
  state.trainQueue.push({ type, msLeft: TROOPS[type].timeSec * 1000 });
  emit('army');
  return null;
}

/** Procesa la cola de entrenamiento. */
function tickTraining(dtMs) {
  const speed = trainingSpeed();
  if (!speed) return;
  let budget = dtMs * speed;
  while (budget > 0 && state.trainQueue.length) {
    const q = state.trainQueue[0];
    const used = Math.min(budget, q.msLeft);
    q.msLeft -= used;
    budget -= used;
    if (q.msLeft <= 0) {
      state.trainQueue.shift();
      state.army[q.type]++;
      incStat('trained');
      addXp(1);
      emit('trained', q.type);
      emit('army');
    }
  }
}

/** Tiempo total (ms) que falta para vaciar la cola. */
function queueTimeLeft() {
  const speed = trainingSpeed() || 1;
  return state.trainQueue.reduce((s, q) => s + q.msLeft, 0) / speed;
}

/** Termina toda la cola con gemas. */
function speedUpTraining() {
  const cost = gemsForMs(queueTimeLeft());
  if (!state.trainQueue.length) return 'La cola está vacía';
  if (state.res.gems < cost) return 'Gemas insuficientes';
  state.res.gems -= cost;
  state.trainQueue.forEach((q) => (q.msLeft = 0));
  tickTraining(1);
  emit('res');
  return null;
}

/** Cancela la tropa en la posición i de la cola y devuelve su coste. */
function cancelTraining(i) {
  const q = state.trainQueue[i];
  if (!q) return;
  state.trainQueue.splice(i, 1);
  for (const [r, v] of Object.entries(TROOPS[q.type].cost)) addRes(r, v);
  emit('army');
}

// ===== render.js =====
// render.js — Dibujo del mundo isométrico: suelo, edificios, tropas, proyectiles y efectos.





const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
let groundCache = null;
const popAnims = new Map(); // id de edificio -> instante en que empezó su animación de "pop"

/** Marca un edificio para que haga una animación de rebote. */
function popBuilding(id) {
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
function drawWorld(ctx, opts) {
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
function pickBuilding(list, sx, sy) {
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

// ===== input.js =====
// input.js — Entrada unificada ratón/táctil: tocar, arrastrar, desplazar la cámara y zoom (rueda o pellizco).


const TAP_SLOP = 8;           // píxeles que se puede mover el dedo y seguir contando como "toque"
const pointers = new Map();   // punteros activos: id -> {x, y}
let press = null;             // pulsación en curso
let pinch = null;             // gesto de pellizco en curso

/**
 * Engancha los eventos al canvas.
 * handlers: { onTap(x,y), onDragStart(x,y) -> bool, onDrag(x,y), onDragEnd(x,y), onFirstInput() }
 * Si onDragStart devuelve true, el arrastre es del juego (mover edificio); si no, se desplaza la cámara.
 */
function initInput(canvas, handlers) {
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => onDown(e, canvas, handlers));
  canvas.addEventListener('pointermove', (e) => onMove(e, handlers));
  canvas.addEventListener('pointerup', (e) => onUp(e, handlers));
  canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); press = null; pinch = null; });
  canvas.addEventListener('wheel', onWheel, { passive: false });
}

function onDown(e, canvas, handlers) {
  handlers.onFirstInput?.();
  canvas.setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    press = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false, custom: false };
  } else if (pointers.size === 2) {
    // Empieza un pellizco: se cancela el toque/arrastre
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: camera.zoom };
    press = null;
  }
}

function onMove(e, handlers) {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, (pinch.zoom * d) / pinch.d);
    return;
  }
  if (!press) return;
  if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > TAP_SLOP) {
    press.moved = true;
    press.custom = !!handlers.onDragStart?.(press.x, press.y);
  }
  if (press.moved) {
    if (press.custom) handlers.onDrag?.(e.clientX, e.clientY);
    else {
      camera.x -= (e.clientX - press.lastX) / camera.zoom;
      camera.y -= (e.clientY - press.lastY) / camera.zoom;
      clampCamera();
    }
  }
  press.lastX = e.clientX;
  press.lastY = e.clientY;
}

function onUp(e, handlers) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (!press) return;
  if (!press.moved) handlers.onTap?.(e.clientX, e.clientY);
  else if (press.custom) handlers.onDragEnd?.(e.clientX, e.clientY);
  press = null;
}

function onWheel(e) {
  e.preventDefault();
  zoomAt(e.clientX, e.clientY, camera.zoom * (e.deltaY < 0 ? 1.1 : 0.9));
}

/** Cambia el zoom manteniendo fijo el punto de pantalla (sx, sy). */
function zoomAt(sx, sy, newZoom) {
  const before = screenToWorld(sx, sy);
  camera.zoom = newZoom;
  clampCamera();
  const after = screenToWorld(sx, sy);
  camera.x += before.x - after.x;
  camera.y += before.y - after.y;
  clampCamera();
}

// ===== enemy.js =====
// enemy.js — Generación procedural de bases enemigas, ataques simulados recibidos y ranking ficticio.





/**
 * Genera una base enemiga de un nivel de dificultad dado. La misma semilla produce la misma base.
 * Devuelve { name, level, seed, buildings, defenders, loot, trophies }.
 */
function generateEnemy(level, seed) {
  const rng = mulberry32(seed);
  const list = [];
  let id = 1;
  const bLevel = () => Math.min(5, 1 + Math.floor((level - 1) / 2) + (rng() < 0.3 ? 1 : 0));
  const add = (type, x, y, lvl = bLevel()) => {
    if (!canPlace(list, type, x, y)) return false;
    const hp = buildingHp(type, lvl);
    list.push({ id: id++, type, x, y, level: lvl, hp, maxHp: hp, alive: true });
    return true;
  };
  const c = 13;
  add('townhall', c, c, Math.min(5, 1 + Math.floor(level / 2)));
  const r = Math.min(6, 3 + Math.floor(level / 3));
  const lo = c - r, hi = c + 2 + r;
  placeTowers(add, level, lo, hi, c);
  if (level >= 2) placeWalls(add, rng, level, lo, hi);
  placeOutside(add, rng, level, lo, hi);
  return {
    name: `${pick(rng, ENEMY_PREFIX)} ${pick(rng, ENEMY_SUFFIX)}`,
    level, seed,
    buildings: list,
    defenders: makeDefenders(rng, level, list),
    loot: {
      gold: Math.round((180 + level * 140) * (0.8 + rng() * 0.4)),
      food: Math.round((180 + level * 140) * (0.8 + rng() * 0.4)),
      wood: Math.round((150 + level * 120) * (0.8 + rng() * 0.4)),
    },
    trophies: 8 + level * 2,
  };
}

/** Torres dentro del anillo: primero esquinas y luego centro de los lados. */
function placeTowers(add, level, lo, hi, c) {
  const count = Math.min(6, Math.ceil(level / 2));
  const spots = [[lo + 1, lo + 1], [hi - 2, hi - 2], [hi - 2, lo + 1], [lo + 1, hi - 2], [c, lo + 1], [c, hi - 2]];
  for (let i = 0; i < count; i++) add('tower', spots[i][0], spots[i][1]);
}

/** Anillo de murallas con algunos huecos (menos huecos cuanto más nivel). */
function placeWalls(add, rng, level, lo, hi) {
  const gap = Math.max(0.04, 0.22 - level * 0.02);
  for (let i = lo; i <= hi; i++) {
    for (const [x, y] of [[i, lo], [i, hi], [lo, i], [hi, i]]) {
      if (rng() > gap) add('wall', x, y, Math.min(5, 1 + Math.floor(level / 3)));
    }
  }
}

/** Productores, almacenes, cuartel y árboles fuera del anillo. */
function placeOutside(add, rng, level, lo, hi) {
  const types = ['farm', 'mine', 'sawmill'];
  const want = [];
  const per = 1 + Math.floor(level / 2);
  types.forEach((t) => { for (let i = 0; i < per; i++) want.push(t); });
  for (let i = 0; i < 1 + Math.floor(level / 3); i++) want.push('storage');
  if (level >= 2) want.push('barracks');
  for (const type of want) {
    for (let tries = 0; tries < 60; tries++) {
      const x = randInt(rng, 2, CONFIG.gridSize - 5), y = randInt(rng, 2, CONFIG.gridSize - 5);
      const s = BUILDINGS[type].size;
      const insideRing = x + s > lo - 1 && x < hi + 2 && y + s > lo - 1 && y < hi + 2;
      if (!insideRing && add(type, x, y)) break;
    }
  }
  for (let i = 0; i < 8; i++) add('tree', randInt(rng, 0, CONFIG.gridSize - 1), randInt(rng, 0, CONFIG.gridSize - 1), 1);
}

/** Tropas defensoras que salen del cuartel enemigo. */
function makeDefenders(rng, level, list) {
  if (!list.some((b) => b.type === 'barracks')) return [];
  const pool = level >= 6 ? ['warrior', 'archer', 'giant', 'mage'] : level >= 4 ? ['warrior', 'archer', 'giant'] : ['warrior', 'archer'];
  const out = [];
  for (let i = 0; i < Math.min(10, level); i++) out.push(pick(rng, pool));
  return out;
}

/** Tres rivales disponibles: dificultad actual, +1 y +2. */
function enemyChoices() {
  const L = state.campaign;
  return [0, 1, 2].map((i) => generateEnemy(L + i, (state.enemySeed + i * 7919 + L * 104729) >>> 0));
}

/** Busca rivales nuevos. */
function rerollEnemies() {
  state.enemySeed = Math.floor(Math.random() * 1e9);
}

/** Nivel de la defensa del jugador (para los ataques simulados). */
function defenseRating() {
  const towers = completedOf('tower').reduce((s, b) => s + b.level * 14, 0);
  const walls = completedOf('wall').reduce((s, b) => s + b.level, 0);
  return towers + walls + thLevel() * 8;
}

/**
 * Simula ataques recibidos mientras el jugador estaba fuera.
 * Aplica pérdidas pequeñas y devuelve una lista de reportes.
 */
function simulateRaids(elapsedMs) {
  const minutes = elapsedMs / 60000;
  if (minutes < CONFIG.raidMinMinutes || state.player.level < 2) return [];
  const rng = mulberry32(Date.now() >>> 0);
  const n = Math.min(3, 1 + Math.floor(minutes / 120));
  const reports = [];
  for (let i = 0; i < n; i++) {
    const power = (12 + state.player.level * 9) * (0.6 + rng() * 0.8);
    const defense = defenseRating() * (0.7 + rng() * 0.6);
    const rep = { name: pick(rng, FAKE_NAMES), repelled: defense >= power, lost: {}, trophies: 0 };
    if (rep.repelled) {
      rep.trophies = 4;
    } else {
      const pct = 0.02 + rng() * 0.03;
      for (const r of ['gold', 'food', 'wood']) {
        rep.lost[r] = Math.floor(state.res[r] * pct);
        state.res[r] -= rep.lost[r];
      }
      rep.trophies = -Math.min(6, state.player.trophies);
    }
    state.player.trophies += rep.trophies;
    reports.push(rep);
  }
  emit('res');
  return reports;
}

/** Ranking local: jugadores ficticios cuyos trofeos crecen con el tiempo + el jugador. */
function rankingList() {
  const rng = mulberry32((state.createdAt % 1e9) >>> 0);
  const days = (Date.now() - state.createdAt) / 86400000;
  const rows = FAKE_NAMES.map((name) => {
    const base = randInt(rng, 10, 700);
    const growth = randInt(rng, 5, 45);
    const trophies = Math.floor(base + growth * days);
    return { name, trophies, level: 1 + Math.floor(trophies / 70), me: false };
  });
  rows.push({ name: 'Tú', trophies: state.player.trophies, level: state.player.level, me: true });
  return rows.sort((a, b) => b.trophies - a.trophies);
}

// ===== combat.js =====
// combat.js — Modo ataque: despliegue, IA de tropas, torres, proyectiles, estrellas y botín.






/** Estado de la batalla en curso. */
const battle = { active: false };

const N = CONFIG.gridSize;
const isUnit = (o) => o && o.team !== undefined;
const isDecor = (b) => !!BUILDINGS[b.type].decor;
/** Edificios que cuentan para el % de destrucción (ni murallas ni decoración). */
const countable = (b) => !isDecor(b) && b.type !== 'wall';

/** Empieza un ataque contra la base enemiga generada "enemy". */
function startBattle(enemy) {
  Object.assign(battle, {
    active: true, ended: false, result: null, enemy,
    timeLeft: CONFIG.attackSeconds,
    buildings: enemy.buildings.map((b) => ({ ...b })),
    units: [], projectiles: [], effects: [],
    // El ejército guardado no se toca hasta el final: si se cierra la pestaña a mitad, no se pierden tropas
    armyAtStart: { ...state.army },
    reserve: { ...state.army },
    troopLvl: Math.max(1, maxBarracksLevel()),
    defendersLeft: enemy.defenders.slice(),
    deployed: 0, unitId: 1, thDown: false, noDeploy: null,
  });
  battle.total = battle.buildings.filter(countable).length;
  battle.selected = firstAvailable();
  rebuildNoDeploy();
  emit('battleStart');
}

/** Primer tipo de tropa que queda en reserva. */
function firstAvailable() {
  return Object.keys(TROOPS).find((t) => battle.reserve[t] > 0) || null;
}

/** Recalcula las casillas prohibidas para desplegar (1 casilla alrededor de cada edificio vivo). */
function rebuildNoDeploy() {
  const g = new Uint8Array(N * N);
  for (const b of battle.buildings) {
    if (!b.alive || isDecor(b)) continue;
    const s = BUILDINGS[b.type].size;
    for (let x = b.x - 1; x <= b.x + s; x++) {
      for (let y = b.y - 1; y <= b.y + s; y++) {
        if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = 1;
      }
    }
  }
  battle.noDeploy = g;
}

/** Porcentaje de destrucción (0–100). */
function destructionPct() {
  if (!battle.total) return 100;
  return (battle.buildings.filter((b) => countable(b) && !b.alive).length / battle.total) * 100;
}

/** Despliega la tropa seleccionada en la casilla (gx, gy). Devuelve error o null. */
function deployAt(gx, gy) {
  if (!battle.active || battle.ended) return null;
  const type = battle.selected;
  if (!type || !battle.reserve[type]) return 'No te quedan tropas de ese tipo';
  const x = Math.floor(gx), y = Math.floor(gy);
  if (x < 0 || y < 0 || x >= N || y >= N) return 'Despliega dentro del mapa';
  if (battle.noDeploy[y * N + x]) return 'Demasiado cerca de los edificios (zona roja)';
  battle.reserve[type]--;
  spawnUnit(type, 'att', gx, gy, battle.troopLvl);
  battle.deployed++;
  sfx('deploy');
  if (!battle.reserve[type]) battle.selected = firstAvailable();
  emit('battleHud');
  return null;
}

function spawnUnit(type, team, x, y, lvl) {
  const st = troopStats(type, lvl);
  battle.units.push({
    id: battle.unitId++, type, team, x, y, st, hp: st.hp, maxHp: st.hp,
    target: null, cd: 0, retarget: 0, alive: true, moving: false, bob: Math.random() * 6,
  });
}

/** Avanza la simulación dt segundos. */
function updateBattle(dt) {
  if (!battle.active || battle.ended) { updateFx(dt); return; }
  battle.timeLeft -= dt;
  activateDefenders();
  for (const u of battle.units) if (u.alive) updateUnit(u, dt);
  updateTowers(dt);
  updateFx(dt);
  battle.units = battle.units.filter((u) => u.alive);
  checkEnd();
}

// ---------- IA de tropas ----------

/** Distancia de un punto a la huella rectangular de un edificio. */
function rectDist(x, y, b) {
  const s = BUILDINGS[b.type].size;
  const dx = Math.max(b.x - x, 0, x - (b.x + s));
  const dy = Math.max(b.y - y, 0, y - (b.y + s));
  return Math.hypot(dx, dy);
}

function targetPos(t) {
  if (isUnit(t)) return { x: t.x, y: t.y };
  const s = BUILDINGS[t.type].size;
  return { x: t.x + s / 2, y: t.y + s / 2 };
}

const distTo = (u, t) => (isUnit(t) ? dist(u.x, u.y, t.x, t.y) : rectDist(u.x, u.y, t));

/** Elemento más cercano de una lista. */
function nearest(u, list) {
  let best = null, bd = Infinity;
  for (const t of list) {
    const d = distTo(u, t);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

/** Elige objetivo: atacantes buscan edificios (Gigante prefiere defensas); defensores buscan atacantes. */
function findTarget(u) {
  const foes = battle.units.filter((o) => o.alive && o.team !== u.team);
  if (u.team === 'def') return nearest(u, foes);
  const close = foes.filter((o) => dist(u.x, u.y, o.x, o.y) < 3);
  if (close.length) return nearest(u, close);
  const alive = battle.buildings.filter((b) => b.alive && countable(b));
  if (u.st.prefersDefense) {
    const defs = alive.filter((b) => BUILDINGS[b.type].defense);
    if (defs.length) return nearest(u, defs);
  }
  return nearest(u, alive);
}

/** Muralla viva que ocupa la casilla (x, y), si la hay. */
function wallAt(x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  return battle.buildings.find((b) => b.alive && b.type === 'wall' && b.x === tx && b.y === ty) || null;
}

function updateUnit(u, dt) {
  u.retarget -= dt;
  if (!u.target || !u.target.alive) {
    u.target = findTarget(u);
  } else if (u.team === 'att' && !isUnit(u.target) && u.retarget <= 0) {
    // Cada medio segundo, un atacante que golpea edificios se defiende si hay enemigos muy cerca
    u.retarget = 0.5;
    const foe = nearest(u, battle.units.filter((o) => o.alive && o.team === 'def' && dist(u.x, u.y, o.x, o.y) < 3));
    if (foe) u.target = foe;
  }
  if (!u.target) { u.moving = false; return; }
  const d = distTo(u, u.target);
  if (d > u.st.range) moveUnit(u, dt);
  else attackWithCooldown(u, dt);
}

function moveUnit(u, dt) {
  const p = targetPos(u.target);
  const len = dist(u.x, u.y, p.x, p.y) || 1;
  const step = u.st.speed * dt;
  const nx = u.x + ((p.x - u.x) / len) * step;
  const ny = u.y + ((p.y - u.y) / len) * step;
  // Las murallas bloquean a los atacantes: si hay una delante, la atacan
  if (u.team === 'att' && u.target.type !== 'wall') {
    const w = wallAt(nx, ny);
    if (w) { u.target = w; u.retarget = 1.5; return; }
  }
  u.x = nx;
  u.y = ny;
  u.moving = true;
}

function attackWithCooldown(u, dt) {
  u.moving = false;
  u.cd -= dt;
  if (u.cd > 0) return;
  u.cd = 1 / u.st.attackRate;
  const t = u.target;
  if (u.st.range > 1.5) {
    const p = targetPos(t);
    fireProjectile(u.x, u.y, p.x, p.y, u.type === 'mage' ? 'magic' : 'arrow', () => hit(u.st, u.team, t, p));
    sfx(u.type === 'mage' ? 'magic' : 'arrow');
  } else {
    hit(u.st, u.team, t, targetPos(t));
    sfx('hit');
  }
}

/** Multiplicador piedra-papel-tijera. */
function bonusMult(bonus, t) {
  if (!bonus) return 1;
  if (isUnit(t)) return bonus[t.type] || 1;
  if (t.type === 'wall') return bonus.wall || 1;
  return bonus.building || 1;
}

/** Aplica el impacto de un ataque (con daño en área si la tropa tiene "splash"). */
function hit(st, team, t, p) {
  if (!st.splash) {
    if (t.alive) damage(t, st.damage * bonusMult(st.bonus, t));
    return;
  }
  battle.effects.push({ kind: 'splash', x: p.x, y: p.y, r: st.splash, t: 0, dur: 0.4 });
  const victims = battle.units.filter((o) => o.alive && o.team !== team && dist(o.x, o.y, p.x, p.y) <= st.splash);
  if (team === 'att') {
    battle.buildings.forEach((b) => { if (b.alive && !isDecor(b) && rectDist(p.x, p.y, b) <= st.splash * 0.5) victims.push(b); });
  }
  victims.forEach((v) => damage(v, st.damage * bonusMult(st.bonus, v)));
}

function damage(t, amount) {
  if (!t.alive) return;
  t.hp -= amount;
  if (t.hp > 0) return;
  t.alive = false;
  if (isUnit(t)) {
    battle.effects.push({ kind: 'puff', x: t.x, y: t.y, t: 0, dur: 0.4 });
  } else {
    const s = BUILDINGS[t.type].size;
    battle.effects.push({ kind: 'boom', x: t.x + s / 2, y: t.y + s / 2, t: 0, dur: 0.6 });
    sfx('boom');
    if (t.type === 'townhall') battle.thDown = true;
    rebuildNoDeploy();
    emit('battleHud');
  }
}

// ---------- Defensas ----------

/** Los defensores salen del cuartel enemigo cuando un atacante se acerca. */
function activateDefenders() {
  if (!battle.defendersLeft.length) return;
  const barracks = battle.buildings.find((b) => b.type === 'barracks' && b.alive);
  if (!barracks) { battle.defendersLeft = []; return; }
  const near = battle.units.some((u) => u.team === 'att' && rectDist(u.x, u.y, barracks) < 7);
  if (!near) return;
  battle.defendersLeft.forEach((type, i) => {
    spawnUnit(type, 'def', barracks.x + 1.5 + Math.cos(i) * 0.8, barracks.y + 1.5 + Math.sin(i) * 0.8,
      Math.min(5, 1 + Math.floor(battle.enemy.level / 2)));
  });
  battle.defendersLeft = [];
}

function updateTowers(dt) {
  for (const b of battle.buildings) {
    if (!b.alive || !BUILDINGS[b.type].defense) continue;
    b.cd = (b.cd || 0) - dt;
    if (b.cd > 0) continue;
    const ts = towerStats(b.level);
    const c = targetPos(b);
    const inRange = battle.units.filter((u) => u.alive && u.team === 'att' && dist(u.x, u.y, c.x, c.y) <= ts.range);
    const t = nearest({ x: c.x, y: c.y }, inRange);
    if (!t) continue;
    b.cd = 1 / ts.fireRate;
    fireProjectile(c.x, c.y, t.x, t.y, 'tower', () => damage(t, ts.damage));
    sfx('arrow');
  }
}

// ---------- Proyectiles y efectos ----------

function fireProjectile(x, y, tx, ty, kind, onHit) {
  const dur = Math.max(0.15, dist(x, y, tx, ty) / 10);
  battle.projectiles.push({ x, y, tx, ty, kind, t: 0, dur, onHit });
}

function updateFx(dt) {
  for (const p of battle.projectiles) {
    p.t += dt;
    if (p.t >= p.dur && !p.done) { p.done = true; if (!battle.ended) p.onHit(); }
  }
  battle.projectiles = battle.projectiles.filter((p) => !p.done);
  battle.effects.forEach((fx) => (fx.t += dt));
  battle.effects = battle.effects.filter((fx) => fx.t < fx.dur);
}

// ---------- Final ----------

function checkEnd() {
  const attackersAlive = battle.units.some((u) => u.team === 'att');
  const reserveLeft = Object.values(battle.reserve).some((v) => v > 0);
  if (destructionPct() >= 100 || battle.timeLeft <= 0 || (battle.deployed > 0 && !attackersAlive && !reserveLeft)) {
    endBattle();
  }
}

/** Termina el ataque: calcula estrellas, botín, XP y trofeos. */
function endBattle() {
  if (!battle.active || battle.ended) return;
  battle.ended = true;
  const pct = Math.floor(destructionPct());
  const stars = (pct >= 50 ? 1 : 0) + (battle.thDown ? 1 : 0) + (pct >= 100 ? 1 : 0);
  const e = battle.enemy;
  const loot = {};
  for (const r of ['gold', 'food', 'wood']) loot[r] = addRes(r, Math.floor((e.loot[r] * pct) / 100));
  const xp = Math.round(10 + pct / 2 + stars * 20 + e.level * 3);
  const trophies = stars > 0 ? Math.round((e.trophies * stars) / 3) : -Math.min(5, state.player.trophies);
  const gems = stars === 3 ? 2 : 0;
  state.player.trophies += trophies;
  state.res.gems += gems;
  addXp(xp);
  incStat('attacks');
  incStat('destroyed', battle.buildings.filter((b) => countable(b) && !b.alive).length);
  if (stars > 0) {
    incStat('wins');
    state.campaign = Math.max(state.campaign, e.level + 1);
  }
  if (stars === 3) incStat('perfect');
  returnSurvivors();
  rerollEnemies();
  battle.result = { stars, pct, loot, xp, trophies, gems, win: stars > 0 };
  sfx(stars > 0 ? 'victory' : 'defeat');
  emit('battleEnd', battle.result);
}

/** Las tropas sin desplegar y las supervivientes vuelven al ejército. */
function returnSurvivors() {
  // Se restan las tropas que salieron (las entrenadas durante el ataque se conservan)
  for (const [t, n] of Object.entries(battle.armyAtStart)) state.army[t] -= n;
  for (const [t, n] of Object.entries(battle.reserve)) state.army[t] += n;
  for (const u of battle.units) if (u.team === 'att' && u.alive) state.army[u.type]++;
  battle.reserve = {};
  emit('army');
}

/** Sale del modo batalla. */
function exitBattle() {
  battle.active = false;
  emit('battleExit');
}

// ===== missions.js =====
// missions.js — Misiones/logros con recompensa en gemas y tutorial guiado de 5 pasos.




/** Progreso de una misión. */
function missionStatus(m) {
  const v = statValue(m.stat);
  return { value: Math.min(v, m.target), target: m.target, done: v >= m.target, claimed: !!state.claimed[m.id] };
}

/** Cobra la recompensa de una misión completada. */
function claimMission(id) {
  const m = MISSIONS.find((x) => x.id === id);
  if (!m) return false;
  const st = missionStatus(m);
  if (!st.done || st.claimed) return false;
  state.claimed[id] = true;
  state.res.gems += m.gems;
  emit('res');
  emit('missions');
  return true;
}

/** Misiones completadas sin cobrar (para el aviso del botón). */
const claimableCount = () =>
  MISSIONS.filter((m) => { const s = missionStatus(m); return s.done && !s.claimed; }).length;

/** Paso actual del tutorial, o null si ya terminó. */
function currentTutorial() {
  if (state.tutorial.done) return null;
  return TUTORIAL_STEPS[state.tutorial.step] || null;
}

/** Avanza el tutorial si se cumplió el objetivo del paso actual. */
function checkTutorial() {
  const s = currentTutorial();
  if (!s || statValue(s.stat) < s.target) return;
  state.tutorial.step++;
  if (state.tutorial.step >= TUTORIAL_STEPS.length) {
    state.tutorial.done = true;
    if (!state.tutorial.rewarded) {
      state.tutorial.rewarded = true; // la recompensa solo se da una vez
      state.res.gems += 10;
      emit('toast', '🎉 ¡Tutorial completado! +10 💎');
      emit('res');
    }
  }
  emit('tutorial');
}

/** Salta el tutorial. */
function skipTutorial() {
  state.tutorial.done = true;
  emit('tutorial');
}

/** Vuelve a empezar el tutorial (desde Ajustes). */
function restartTutorial() {
  state.tutorial = { step: 0, done: false, rewarded: !!state.tutorial.rewarded };
  emit('tutorial');
}

// ===== ui.js =====
// ui.js — HUD, avisos, ventana modal, panel del edificio seleccionado, tutorial, HUD de batalla y animaciones DOM.








// ================= ACCIONES (delegación de clics) =================
const uiActions = {};

/** Registra acciones: los elementos con data-act="nombre" llaman a uiActions[nombre](dataset). */
function registerActions(map) {
  Object.assign(uiActions, map);
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const fn = uiActions[t.dataset.act];
  if (!fn) return;
  sfx('click');
  fn(t.dataset, t);
});

/** Tres estrellas: las conseguidas brillan y las que faltan se ven apagadas. */
const starsHtml = (n) => [0, 1, 2].map((i) => `<span class="${i < n ? 'star-on' : 'star-off'}">★</span>`).join('');

/** HTML de un coste, marcando en rojo lo que falta. */
function costHtml(cost) {
  return Object.entries(cost)
    .map(([r, v]) => `<span class="cost ${(state.res[r] || 0) < v ? 'lack' : ''}">${RESOURCES[r].icon}${fmt(v)}</span>`)
    .join(' ');
}

// ================= HUD SUPERIOR =================

/** Crea los elementos del HUD superior. */
function initHud() {
  const res = ['gold', 'food', 'wood'].map((r) => `
    <div class="chip res" id="chip-${r}">
      <span class="ico">${RESOURCES[r].icon}</span>
      <div class="val"><b id="val-${r}">0</b><div class="cap"><i id="cap-${r}" style="background:${RESOURCES[r].color}"></i></div></div>
    </div>`).join('');
  qs('#hud').innerHTML = `
    <div class="chip lvl" id="chip-level" title="Nivel y experiencia">
      <span class="star">⭐<b id="val-level">1</b></span>
      <div class="val"><small id="val-xp">0/100 XP</small><div class="cap"><i id="cap-xp" style="background:#ffd54f"></i></div></div>
    </div>
    ${res}
    <div class="chip" id="chip-gems"><span class="ico">💎</span><b id="val-gems">0</b></div>
    <div class="chip small" id="chip-trophies" title="Trofeos"><span class="ico">🏆</span><b id="val-trophies">0</b></div>
    <div class="chip small" id="chip-army" title="Ejército"><span class="ico">⚔️</span><b id="val-army">0</b></div>`;
}

/** Actualiza los valores del HUD. */
function updateHud() {
  for (const r of ['gold', 'food', 'wood']) {
    const cap = capacity(r);
    qs(`#val-${r}`).textContent = fmt(state.res[r]);
    qs(`#cap-${r}`).style.width = Math.min(100, (state.res[r] / cap) * 100) + '%';
    qs(`#chip-${r}`).title = `${RESOURCES[r].name}: ${fmt(state.res[r])} / ${fmt(cap)}`;
  }
  const p = state.player;
  qs('#val-gems').textContent = fmt(state.res.gems);
  qs('#val-level').textContent = p.level;
  qs('#val-xp').textContent = `${fmt(p.xp)}/${fmt(xpForLevel(p.level))} XP`;
  qs('#cap-xp').style.width = (p.xp / xpForLevel(p.level)) * 100 + '%';
  qs('#val-trophies').textContent = p.trophies;
  qs('#val-army').textContent = `${armyHousing()}/${armyCapacity()}`;
  const n = claimableCount();
  const badge = qs('#missionBadge');
  badge.textContent = n;
  badge.classList.toggle('hidden', n === 0);
}

// ================= AVISOS Y ANIMACIONES =================

/** Muestra un aviso breve. kind: 'info' | 'error' | 'good' */
function toast(msg, kind = 'info') {
  const t = el('div', 'toast ' + kind, msg);
  qs('#toasts').appendChild(t);
  if (kind === 'error') sfx('error');
  setTimeout(() => t.classList.add('out'), 2200);
  setTimeout(() => t.remove(), 2700);
}

/** Texto flotante que sube y se desvanece. */
function floatText(text, sx, sy, color = '#fff') {
  const f = el('div', 'float-text', text);
  f.style.left = sx + 'px';
  f.style.top = sy + 'px';
  f.style.color = color;
  document.body.appendChild(f);
  f.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-60px)', opacity: 0 }],
    { duration: 1200, easing: 'ease-out' }).onfinish = () => f.remove();
}

/** Iconos de recurso que vuelan desde el edificio hasta el HUD. */
function flyResource(res, amount, sx, sy) {
  const target = qs(`#chip-${res}`);
  if (!target) return;
  const tr = target.getBoundingClientRect();
  const n = Math.min(7, 2 + Math.floor(amount / 80));
  for (let i = 0; i < n; i++) {
    const s = el('div', 'fly', RESOURCES[res].icon);
    s.style.left = sx + 'px';
    s.style.top = sy + 'px';
    document.body.appendChild(s);
    const dx = tr.left + 16 - sx, dy = tr.top + 14 - sy, rx = (Math.random() - 0.5) * 70;
    s.animate([
      { transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 },
      { transform: `translate(calc(-50% + ${rx}px), calc(-50% - 50px)) scale(1.2)`, opacity: 1, offset: 0.3 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: 0.9 },
    ], { duration: 850 + i * 70, easing: 'ease-in-out' }).onfinish = () => {
      s.remove();
      target.classList.add('bump');
      setTimeout(() => target.classList.remove('bump'), 180);
    };
  }
  floatText(`+${fmt(amount)} ${RESOURCES[res].icon}`, sx, sy - 20, '#fff');
}

/** Cartel grande en el centro (subida de nivel, etc.). */
function showBanner(html) {
  const b = el('div', 'banner', html);
  document.body.appendChild(b);
  setTimeout(() => b.classList.add('out'), 1800);
  setTimeout(() => b.remove(), 2400);
}

// ================= VENTANA MODAL =================
let modalRender = null;

/** Abre la ventana modal. render() devuelve HTML y se vuelve a llamar con refreshModal(). */
function openModal(title, render) {
  modalRender = render;
  qs('#modalTitle').innerHTML = title;
  qs('#modal').classList.remove('hidden');
  refreshModal();
  qs('#modalBody').scrollTop = 0;
}

/** Vuelve a dibujar el contenido de la modal conservando el scroll. */
function refreshModal() {
  if (!modalRender) return;
  const body = qs('#modalBody');
  const top = body.scrollTop;
  body.innerHTML = modalRender();
  body.scrollTop = top;
}

function closeModal() {
  modalRender = null;
  qs('#modal').classList.add('hidden');
}

const modalOpen = () => !!modalRender;

// ================= PANEL DEL EDIFICIO SELECCIONADO =================

/** Línea de estado de un edificio (producción, capacidad, obras...). */
function statusLine(b) {
  const d = BUILDINGS[b.type];
  if (b.build) return `🔨 ${b.level === 0 ? 'Construyendo' : 'Mejorando a nivel ' + b.build.toLevel}… <b data-ends="${b.build.end}"></b>`;
  if (d.produces) {
    const r = RESOURCES[d.produces];
    return `${r.icon} ${fmt(productionPerHour(b.type, b.level))}/h · guardado ${fmt(b.stored)}/${fmt(bufferMax(b))}`;
  }
  if (d.capacity) return `📦 +${fmt(buildingCapacity(b.type, b.level))} de capacidad por recurso (total ${fmt(capacity('gold'))})`;
  if (b.type === 'barracks') return `⚔️ Ejército ${armyHousing()}/${armyCapacity()}`;
  return d.desc;
}

/** Dibuja (o esconde) el panel inferior del edificio seleccionado. */
function renderSelPanel() {
  const panel = qs('#selPanel');
  const b = session.mode === 'home' ? getBuilding(session.selectedId) : null;
  if (!b) { panel.classList.add('hidden'); return; }
  const d = BUILDINGS[b.type];
  const upErr = checkUpgrade(b);
  const canUp = !d.decor && !b.build && b.level < 5;
  const btns = [];
  if (b.build) btns.push(`<button class="btn gem" data-act="speedUp">⚡ Acelerar 💎<span data-gems-ends="${b.build.end}"></span></button>`);
  if (canUp) btns.push(`<button class="btn ${upErr ? 'off' : 'ok'}" data-act="upgrade">⬆️ Mejorar ${costHtml(scaledCost(b.type, b.level + 1))}</button>`);
  if (b.type === 'barracks' && b.level > 0) btns.push('<button class="btn" data-act="openArmy">⚔️ Entrenar</button>');
  btns.push('<button class="btn" data-act="move">✋ Mover</button>');
  btns.push('<button class="btn" data-act="info">ℹ️ Info</button>');
  if (b.type !== 'townhall') btns.push(`<button class="btn danger" data-act="sell">💰 Vender ${costHtml(sellValue(b)).replace(/lack/g, '')}</button>`);
  panel.innerHTML = `
    <div class="sel-head"><span class="sel-ico">${d.icon || (d.decor === 'tree' ? '🌳' : d.decor === 'flowers' ? '🌷' : '🧱')}</span>
      <div><b>${d.name}</b> <small>${b.level ? 'Nivel ' + b.level : 'En construcción'}</small>
      <div class="sel-status">${statusLine(b)}</div>${canUp && upErr ? `<div class="sel-warn">${upErr}</div>` : ''}</div>
      <button class="x" data-act="deselect">✕</button></div>
    <div class="sel-actions">${btns.join('')}</div>`;
  panel.classList.remove('hidden');
}

// ================= BARRA DE COLOCACIÓN =================

/** Muestra u oculta la barra Confirmar/Cancelar al colocar o mover. */
function renderPlaceBar() {
  const bar = qs('#placeBar');
  const g = session.ghost;
  if (!g || (session.mode !== 'place' && session.mode !== 'move')) { bar.classList.add('hidden'); return; }
  const d = BUILDINGS[g.type];
  bar.innerHTML = `<span>${session.mode === 'move' ? 'Mover' : 'Colocar'} <b>${d.name}</b>: toca o arrastra en el mapa</span>
    <button class="btn ok" data-act="confirmPlace" ${g.valid ? '' : 'disabled'}>✔ Confirmar</button>
    <button class="btn danger" data-act="cancelPlace">✖ Cancelar</button>`;
  bar.classList.remove('hidden');
}

// ================= TUTORIAL =================

/** Muestra el paso actual del tutorial y resalta el botón correspondiente. */
function renderTutorial() {
  const box = qs('#tutorial');
  document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
  const s = currentTutorial();
  if (!s || battle.active) { box.classList.add('hidden'); return; }
  box.innerHTML = `<div class="tut-step">Tutorial ${state.tutorial.step + 1}/${TUTORIAL_STEPS.length}</div>
    <b>${s.title}</b><p>${s.text}</p><button class="link" data-act="skipTutorial">Saltar tutorial</button>`;
  box.classList.remove('hidden');
  if (s.highlight) qs('#' + s.highlight)?.classList.add('pulse');
}

// ================= HUD DE BATALLA =================

/** Dibuja la barra de tropas y la cabecera durante un ataque. */
function renderBattleHud() {
  const hud = qs('#battleHud');
  document.body.classList.toggle('in-battle', !!battle.active);
  if (!battle.active) { hud.classList.add('hidden'); return; }
  const troops = Object.keys(TROOPS).filter((t) => (battle.reserve[t] || 0) > 0 || battle.selected === t);
  hud.innerHTML = `
    <div class="b-top">
      <div><b>${battle.enemy.name}</b> <small>Nv ${battle.enemy.level}</small></div>
      <div class="b-stats"><span id="bTime">⏱ 3:00</span><span id="bPct">0%</span><span id="bStars">☆☆☆</span></div>
    </div>
    <div class="b-bottom">
      <div class="b-troops">${troops.map((t) => `
        <button class="troop ${battle.selected === t ? 'sel' : ''}" data-act="selectTroop" data-type="${t}" ${battle.reserve[t] ? '' : 'disabled'}>
          <span>${TROOPS[t].icon}</span><b>x${battle.reserve[t] || 0}</b></button>`).join('') || '<i>Sin tropas en reserva</i>'}
      </div>
      <button class="btn danger" data-act="endBattle">🏳️ Terminar</button>
    </div>`;
  hud.classList.remove('hidden');
  updateBattleHudLive();
}

/** Actualiza temporizador, % y estrellas (cada pocos frames). */
function updateBattleHudLive() {
  if (!battle.active || !qs('#bTime')) return;
  const t = Math.max(0, Math.ceil(battle.timeLeft));
  const pct = Math.floor(destructionPct());
  const stars = (pct >= 50 ? 1 : 0) + (battle.thDown ? 1 : 0) + (pct >= 100 ? 1 : 0);
  qs('#bTime').textContent = `⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  qs('#bPct').textContent = `💥 ${pct}%`;
  qs('#bStars').innerHTML = starsHtml(stars);
}

// ================= TEMPORIZADORES EN TEXTO =================

/** Actualiza los contadores [data-ends] y costes en gemas [data-gems-ends]. */
function updateTimers() {
  const now = Date.now();
  document.querySelectorAll('[data-ends]').forEach((e) => (e.textContent = fmtTime((+e.dataset.ends - now) / 1000)));
  document.querySelectorAll('[data-gems-ends]').forEach((e) => (e.textContent = gemsForMs(+e.dataset.gemsEnds - now)));
}

// ===== menus.js =====
// menus.js — Contenido de las ventanas: Construir, Ejército, Atacar/Ranking, Misiones, Ajustes, Info y reportes.








const decorIcon = (type) => BUILDINGS[type].icon || { tree: '🌳', flowers: '🌷', wall: '🧱' }[type];

// ================= CONSTRUIR =================

function buildCard(type) {
  const d = BUILDINGS[type];
  const err = checkBuild(type);
  const max = maxCountFor(type, thLevel());
  const locked = state.player.level < d.reqLevel;
  return `<button class="card ${err ? 'off' : ''}" data-act="pickBuild" data-type="${type}">
    <div class="card-ico">${decorIcon(type)}</div>
    <b>${d.name}</b>
    <small>${locked ? `🔒 Nivel ${d.reqLevel}` : `${countType(type)}/${max} · ⏱ ${fmtTime(buildTimeMs(type, 1) / 1000)}`}</small>
    <div class="card-cost">${costHtml(scaledCost(type, 1))}</div>
  </button>`;
}

/** Abre el menú de construcción. */
function openBuildMenu() {
  openModal('🔨 Construir', () => BUILD_CATEGORIES.map((c) => {
    const types = Object.keys(BUILDINGS).filter((t) => BUILDINGS[t].category === c.id);
    return `<h3>${c.name}</h3><div class="cards">${types.map(buildCard).join('')}</div>`;
  }).join('') + `<p class="hint">Constructores ocupados: ${state.buildings.filter((b) => b.build && !BUILDINGS[b.type].noBuilder).length}/${CONFIG.builders}. Murallas y decoración no ocupan constructor.</p>`);
}

// ================= EJÉRCITO =================

function troopCard(type) {
  const st = troopStats(type, Math.max(1, maxBarracksLevel()));
  const err = checkTrain(type);
  const locked = maxBarracksLevel() < st.reqBarracks;
  return `<div class="troop-card ${locked ? 'off' : ''}">
    <div class="card-ico">${st.icon}</div>
    <div class="troop-info"><b>${st.name}</b> <small>x${state.army[type]} listos</small>
      <small class="desc">${st.desc}</small>
      <small>❤️ ${st.hp} · ⚔️ ${Math.round(st.damage)} · 🎯 ${st.range} · 🏠 ${st.housing} · ⏱ ${st.timeSec}s</small></div>
    <button class="btn ${err ? 'off' : 'ok'}" data-act="train" data-type="${type}">
      ${locked ? `🔒 Cuartel ${st.reqBarracks}` : 'Entrenar ' + costHtml(st.cost)}</button>
  </div>`;
}

function queueHtml() {
  if (!state.trainQueue.length) return '<p class="hint">La cola de entrenamiento está vacía.</p>';
  const left = queueTimeLeft();
  return `<div class="queue">${state.trainQueue.map((q, i) =>
    `<button class="q-item" data-act="cancelTrain" data-i="${i}" title="Cancelar">${TROOPS[q.type].icon}<small>✕</small></button>`).join('')}</div>
    <p class="hint">Listo en <b data-ends="${Date.now() + left}"></b> (${trainingSpeed()} cuartel/es entrenando)
    <button class="btn gem" data-act="speedTrain">⚡ Terminar ya 💎${gemsForMs(left)}</button></p>`;
}

/** Abre el menú de ejército. */
function openArmyMenu() {
  openModal('⚔️ Ejército', () => {
    if (!trainingSpeed()) return '<p class="empty">Necesitas un <b>Cuartel</b> terminado para entrenar tropas.<br><br><button class="btn ok" data-act="openBuild">🔨 Ir a Construir</button></p>';
    return `<div class="army-bar">🏠 Capacidad: <b>${armyHousing()}/${armyCapacity()}</b> · Nivel de tropas: <b>${maxBarracksLevel()}</b></div>
      <p class="hint">💡 Guerrero vence a Arquero · Arquero vence a Mago y Gigante · Mago arrasa grupos de Guerreros · Gigante derriba murallas.</p>
      ${Object.keys(TROOPS).map(troopCard).join('')}
      <h3>Cola de entrenamiento</h3>${queueHtml()}`;
  });
}

// ================= ATACAR / RANKING =================

function enemyCard(e, i) {
  const diff = ['Normal', 'Difícil', 'Muy difícil'][i];
  const nT = e.buildings.filter((b) => b.type === 'tower').length;
  const nW = e.buildings.filter((b) => b.type === 'wall').length;
  return `<div class="enemy-card d${i}">
    <div><b>${e.name}</b> <small>Nivel ${e.level} · ${diff}</small>
    <small>🏹 ${nT} torres · 🧱 ${nW} murallas · 👥 ${e.defenders.length} defensores</small>
    <small>Botín: ${RESOURCES.gold.icon}${fmt(e.loot.gold)} ${RESOURCES.food.icon}${fmt(e.loot.food)} ${RESOURCES.wood.icon}${fmt(e.loot.wood)} · 🏆 ${e.trophies}</small></div>
    <button class="btn ok" data-act="attack" data-i="${i}" ${armyCount() ? '' : 'disabled'}>⚔️ ¡Atacar!</button>
  </div>`;
}

function rankingHtml() {
  return `<table class="rank"><tr><th>#</th><th>Jugador</th><th>Nv</th><th>🏆</th></tr>
    ${rankingList().map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}</td><td>${r.name}</td><td>${r.level}</td><td>${r.trophies}</td></tr>`).join('')}
  </table><p class="hint">Ranking local simulado. Gana trofeos atacando y defendiendo.</p>`;
}

/** Abre el menú de ataque (rivales y ranking). */
function openAttackMenu() {
  openModal('🗺️ Atacar', () => {
    const tabs = `<div class="tabs"><button class="${session.attackTab === 'rivals' ? 'sel' : ''}" data-act="attackTab" data-tab="rivals">Rivales</button>
      <button class="${session.attackTab === 'rank' ? 'sel' : ''}" data-act="attackTab" data-tab="rank">🏆 Ranking</button></div>`;
    if (session.attackTab === 'rank') return tabs + rankingHtml();
    const choices = enemyChoices();
    session.enemyChoices = choices;
    const warn = armyCount() ? `Tropas listas: ${Object.entries(state.army).filter(([, n]) => n).map(([t, n]) => TROOPS[t].icon + n).join(' ')}`
      : '⚠️ No tienes tropas. Entrena algunas en el <b>Ejército</b>.';
    return `${tabs}<p class="hint">${warn}</p>${choices.map(enemyCard).join('')}
      <button class="btn" data-act="reroll">🔄 Buscar otros rivales</button>`;
  });
}

// ================= MISIONES =================

/** Abre la lista de misiones. */
function openMissionsMenu() {
  openModal('📜 Misiones', () => MISSIONS.map((m) => {
    const s = missionStatus(m);
    const btn = s.claimed ? '<span class="done">✔ Cobrada</span>'
      : `<button class="btn ${s.done ? 'ok' : 'off'}" data-act="claim" data-id="${m.id}" ${s.done ? '' : 'disabled'}>💎 ${m.gems}</button>`;
    return `<div class="mission ${s.claimed ? 'claimed' : ''}"><div><b>${m.name}</b><small>${m.desc}</small>
      <div class="prog"><i style="width:${(s.value / s.target) * 100}%"></i><span>${fmt(s.value)}/${fmt(s.target)}</span></div></div>${btn}</div>`;
  }).join(''));
}

// ================= AJUSTES =================

/** Abre los ajustes. */
function openSettingsMenu() {
  openModal('⚙️ Ajustes', () => `
    <div class="setting"><span>🔊 Sonido</span><button class="btn" data-act="toggleSound">${state.settings.sound ? 'Activado' : 'Desactivado'}</button></div>
    <div class="setting"><span>💾 Exportar partida (JSON)</span><button class="btn" data-act="exportSave">Descargar</button></div>
    <div class="setting"><span>📂 Importar partida</span><button class="btn" data-act="importSave">Elegir archivo</button></div>
    <div class="setting"><span>🎓 Tutorial</span><button class="btn" data-act="restartTutorial">Repetir</button></div>
    <div class="setting"><span>🗑️ Reiniciar partida</span><button class="btn danger" data-act="resetGame">Reiniciar</button></div>
    <p class="hint">La partida se guarda sola cada 10 s y al cerrar la pestaña. Juego original con licencia MIT: todo el arte se dibuja por código.</p>`);
}

// ================= INFO DE EDIFICIO =================

/** Tabla con los valores por nivel de un edificio. */
function openInfo(b) {
  const d = BUILDINGS[b.type];
  const rows = [1, 2, 3, 4, 5].map((l) => {
    let extra = '';
    if (d.produces) extra = `${fmt(productionPerHour(b.type, l))}/h`;
    return `<tr class="${l === b.level ? 'me' : ''}"><td>${l}</td><td>${costHtml(scaledCost(b.type, l)).replace(/lack/g, '')}</td>
      <td>${fmtTime(buildTimeMs(b.type, l) / 1000)}</td><td>${fmt(buildingHp(b.type, l))}</td><td>${extra}</td></tr>`;
  }).join('');
  openModal(`${decorIcon(b.type)} ${d.name}`, () => `<p>${d.desc}</p>
    ${d.decor ? '' : `<table class="rank"><tr><th>Nv</th><th>Coste</th><th>Tiempo</th><th>❤️</th><th>${d.produces ? 'Prod.' : ''}</th></tr>${rows}</table>`}`);
}

// ================= REPORTES =================

/** Resultado de un ataque. */
function openBattleResult(r, enemyName) {
  openModal(r.win ? '🏆 ¡Victoria!' : '💀 Derrota', () => `
    <div class="result"><div class="big-stars">${starsHtml(r.stars)}</div>
    <p><b>${enemyName}</b> — destrucción ${r.pct}%</p>
    <p>Botín: ${RESOURCES.gold.icon} ${fmt(r.loot.gold)} · ${RESOURCES.food.icon} ${fmt(r.loot.food)} · ${RESOURCES.wood.icon} ${fmt(r.loot.wood)}</p>
    <p>⭐ +${r.xp} XP · 🏆 ${r.trophies >= 0 ? '+' : ''}${r.trophies}${r.gems ? ` · 💎 +${r.gems}` : ''}</p>
    <button class="btn ok" data-act="leaveBattle">🏰 Volver a casa</button></div>`);
}

/** Ataques recibidos mientras el jugador estaba fuera. */
function openRaidReport(reports) {
  openModal('🛡️ Ataques recibidos', () => `<p class="hint">Mientras estabas fuera…</p>` + reports.map((r) => `
    <div class="mission"><div><b>${r.name}</b><small>${r.repelled ? '✅ ¡Tus defensas lo rechazaron!' :
      `❌ Te robó ${RESOURCES.gold.icon}${fmt(r.lost.gold)} ${RESOURCES.food.icon}${fmt(r.lost.food)} ${RESOURCES.wood.icon}${fmt(r.lost.wood)}`}</small></div>
      <span>🏆 ${r.trophies >= 0 ? '+' : ''}${r.trophies}</span></div>`).join('') +
    '<p class="hint">💡 Construye Torres y Murallas para defenderte mejor.</p>');
}

// ===== main.js =====
// main.js — Arranque, bucle del juego, control de la entrada y acciones de los botones.














const canvas = qs('#game');
const ctx = canvas.getContext('2d');
let homeCamera = null;   // cámara de la base guardada durante un ataque
let resetting = false;   // evita guardar mientras se reinicia la partida
let lastDeployError = 0;

// ================= COLOCAR / MOVER EDIFICIOS =================

/** Mueve el fantasma a (x, y) y comprueba si la posición es válida. */
function setGhost(x, y) {
  const g = session.ghost;
  const s = BUILDINGS[g.type].size;
  g.x = clamp(x, 0, CONFIG.gridSize - s);
  g.y = clamp(y, 0, CONFIG.gridSize - s);
  g.valid = canPlace(state.buildings, g.type, g.x, g.y, g.moveId ?? null)
    && (session.mode === 'move' || !checkBuild(g.type));
  renderPlaceBar();
}

/** Casilla origen para un edificio centrado en el punto de pantalla (sx, sy). */
function ghostTileAt(sx, sy) {
  const g = screenToGrid(sx, sy);
  const s = BUILDINGS[session.ghost.type].size;
  return { x: Math.floor(g.x) - Math.floor((s - 1) / 2), y: Math.floor(g.y) - Math.floor((s - 1) / 2) };
}

function beginPlace(type) {
  const err = checkBuild(type);
  if (err) return toast(err, 'error');
  closeModal();
  select(null);
  session.mode = 'place';
  const c = centerTile();
  const spot = findFreeSpot(state.buildings, type, c.x, c.y) || c;
  session.ghost = { type, x: spot.x, y: spot.y };
  setGhost(spot.x, spot.y);
}

function beginMove(b) {
  session.mode = 'move';
  session.ghost = { type: b.type, x: b.x, y: b.y, moveId: b.id };
  setGhost(b.x, b.y);
  renderSelPanel();
}

function confirmPlace() {
  const g = session.ghost;
  if (!g) return;
  if (session.mode === 'move') {
    const err = moveBuilding(getBuilding(g.moveId), g.x, g.y);
    if (err) return toast(err, 'error');
    sfx('build');
    popBuilding(g.moveId);
    return cancelPlace();
  }
  const err = placeNew(g.type, g.x, g.y);
  if (err) return toast(err, 'error');
  sfx('build');
  popBuilding(state.buildings[state.buildings.length - 1].id);
  // Murallas y decoración: se sigue colocando en una casilla contigua
  if (BUILDINGS[g.type].repeat && !checkBuild(g.type)) {
    const next = findFreeSpot(state.buildings, g.type, g.x + 1, g.y);
    if (next) return setGhost(next.x, next.y);
  }
  cancelPlace();
}

function cancelPlace() {
  session.mode = 'home';
  session.ghost = null;
  renderPlaceBar();
  renderSelPanel();
}

function select(id) {
  session.selectedId = id;
  renderSelPanel();
}

// ================= ENTRADA (toques y arrastres) =================

function onTap(sx, sy) {
  if (battle.active) {
    const g = screenToGrid(sx, sy);
    const err = deployAt(g.x, g.y);
    if (err && performance.now() - lastDeployError > 1200) {
      toast(err, 'error');
      lastDeployError = performance.now();
    }
    return;
  }
  if (session.ghost) {
    const t = ghostTileAt(sx, sy);
    const g = session.ghost;
    if (t.x === g.x && t.y === g.y && g.valid) confirmPlace(); // tocar dos veces = confirmar
    else setGhost(t.x, t.y);
    return;
  }
  const b = pickBuilding(state.buildings, sx, sy);
  if (b && readyToCollect(b) && collect(b) > 0) return;
  select(b ? b.id : null);
}

function onDragStart(sx, sy) {
  if (battle.active) return false;
  if (session.ghost) {
    const t = ghostTileAt(sx, sy), g = session.ghost, s = BUILDINGS[g.type].size;
    return Math.abs(t.x - g.x) <= s && Math.abs(t.y - g.y) <= s; // arrastrar el fantasma
  }
  const b = pickBuilding(state.buildings, sx, sy);
  if (b && b.id === session.selectedId) { beginMove(b); return true; } // arrastrar el seleccionado lo mueve
  return false;
}

function onDrag(sx, sy) {
  if (!session.ghost) return;
  const t = ghostTileAt(sx, sy);
  if (t.x !== session.ghost.x || t.y !== session.ghost.y) setGhost(t.x, t.y);
}

// ================= ATAQUE =================

function beginBattle(enemy) {
  if (!armyCount()) return toast('Entrena tropas antes de atacar', 'error');
  closeModal();
  select(null);
  homeCamera = { ...camera };
  startBattle(enemy);
  camera.zoom = defaultZoom();
  centerOn(14.5, 14.5);
  renderBattleHud();
  renderTutorial();
  toast('Elige tropa abajo y toca fuera de la zona roja para desplegar', 'good');
}

function leaveBattle() {
  closeModal();
  exitBattle();
  if (homeCamera) Object.assign(camera, homeCamera);
  renderBattleHud();
  renderTutorial();
  saveGame();
}

// ================= AJUSTES =================

function downloadSave() {
  const blob = new Blob([exportSave()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fortaleza-viva-partida-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Partida exportada', 'good');
}

function pickImport() {
  const input = qs('#importFile');
  input.value = '';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      importSave(await file.text());
      resetting = true;
      location.reload();
    } catch (e) {
      toast(e.message || 'Archivo no válido', 'error');
    }
  };
  input.click();
}

function resetGame() {
  if (!confirm('¿Seguro que quieres reiniciar? Se perderá TODO tu progreso.')) return;
  if (!confirm('Última confirmación: ¿borrar la partida y empezar de cero?')) return;
  resetting = true;
  wipeSave();
  location.reload();
}

// ================= ACCIONES DE BOTONES =================
const current = () => getBuilding(session.selectedId);
const report = (err, okMsg) => (err ? toast(err, 'error') : okMsg && toast(okMsg, 'good'));

registerActions({
  closeModal: () => (battle.active && battle.ended ? leaveBattle() : closeModal()),
  openBuild: openBuildMenu, openArmy: openArmyMenu, openAttack: openAttackMenu,
  openMissions: openMissionsMenu, openSettings: openSettingsMenu,
  pickBuild: (d) => beginPlace(d.type),
  confirmPlace, cancelPlace,
  deselect: () => select(null),
  upgrade: () => { const err = startUpgrade(current()); if (!err) sfx('build'); report(err); renderSelPanel(); },
  speedUp: () => { report(speedUp(current())); renderSelPanel(); },
  move: () => beginMove(current()),
  info: () => openInfo(current()),
  sell: () => {
    const b = current();
    if (b && confirm(`¿Vender ${BUILDINGS[b.type].name}? Recuperas el 50 % del coste.`)) { report(sellBuilding(b)); sfx('coin'); renderSelPanel(); }
  },
  train: (d) => { const err = trainTroop(d.type); if (!err) sfx('train'); report(err); refreshModal(); },
  cancelTrain: (d) => { cancelTraining(+d.i); refreshModal(); },
  speedTrain: () => { report(speedUpTraining()); refreshModal(); },
  attackTab: (d) => { session.attackTab = d.tab; refreshModal(); },
  attack: (d) => beginBattle(session.enemyChoices[+d.i]),
  reroll: () => { rerollEnemies(); refreshModal(); },
  claim: (d) => { if (claimMission(d.id)) { sfx('coin'); toast('¡Recompensa cobrada!', 'good'); refreshModal(); } },
  toggleSound: () => { state.settings.sound = !state.settings.sound; setSoundEnabled(state.settings.sound); refreshModal(); },
  exportSave: downloadSave, importSave: pickImport, resetGame,
  restartTutorial: () => { restartTutorial(); closeModal(); },
  skipTutorial,
  selectTroop: (d) => { battle.selected = d.type; renderBattleHud(); },
  endBattle: () => { if (confirm('¿Terminar el ataque ahora?')) endBattle(); },
  leaveBattle,
});

// ================= EVENTOS DEL JUEGO =================

on('collected', ({ b, res, amount }) => {
  const s = BUILDINGS[b.type].size;
  const p = gridToScreen(b.x + s / 2, b.y + s / 2);
  flyResource(res, amount, p.x, p.y - 40);
  sfx('coin');
});
on('buildComplete', (b) => {
  popBuilding(b.id);
  const d = BUILDINGS[b.type];
  if (!d.decor && b.type !== 'wall') { sfx('complete'); toast(`✅ ${d.name} nivel ${b.level} terminado`, 'good'); }
  renderSelPanel();
  if (modalOpen()) refreshModal();
});
on('levelup', (lvl) => { sfx('levelup'); showBanner(`⭐ ¡Nivel ${lvl}! ⭐<small>+3 💎 · nuevos edificios disponibles</small>`); });
on('toast', (msg) => toast(msg));
on('tutorial', renderTutorial);
on('trained', () => { if (modalOpen()) refreshModal(); });
on('battleHud', renderBattleHud);
on('battleEnd', (r) => setTimeout(() => openBattleResult(r, battle.enemy.name), 900));

// ================= BUCLE PRINCIPAL =================
let lastFrame = performance.now();
let lastEco = Date.now();
let uiTimer = 0;

function draw() {
  if (battle.active) {
    drawWorld(ctx, {
      buildings: battle.buildings, units: battle.units, projectiles: battle.projectiles,
      effects: battle.effects, battle: true, noDeploy: battle.ended ? null : battle.noDeploy,
    });
  } else {
    const hideId = session.ghost?.moveId;
    drawWorld(ctx, {
      buildings: hideId ? state.buildings.filter((b) => b.id !== hideId) : state.buildings,
      ghost: session.ghost, selectedId: session.selectedId,
    });
  }
}

function frame(t) {
  const dt = Math.min(100, t - lastFrame);
  lastFrame = t;
  const now = Date.now();
  tickEconomy(Math.min(now - lastEco, CONFIG.offlineMaxHours * 3600000));
  lastEco = now;
  updateTweens(dt);
  if (battle.active) updateBattle(dt / 1000);
  draw();
  uiTimer += dt;
  if (uiTimer > 250) {
    uiTimer = 0;
    updateHud();
    updateTimers();
    updateBattleHudLive();
    checkTutorial();
  }
  requestAnimationFrame(frame);
}

function safeSave() {
  if (!resetting) saveGame();
}

// ================= ARRANQUE =================

function boot() {
  const elapsed = loadGame();
  if (elapsed === null) newGame();
  else tickEconomy(Math.min(elapsed, CONFIG.offlineMaxHours * 3600000)); // producción offline (máx. 8 h)
  setSoundEnabled(state.settings.sound);
  resizeView(canvas);
  camera.zoom = defaultZoom();
  centerOn(15.5, 15.5);
  initHud();
  updateHud();
  renderTutorial();
  initInput(canvas, { onTap, onDragStart, onDrag, onFirstInput: unlockAudio });
  window.addEventListener('resize', () => { resizeView(canvas); clampCamera(); });
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  setInterval(safeSave, CONFIG.saveIntervalMs);
  window.addEventListener('beforeunload', safeSave);
  window.addEventListener('pagehide', safeSave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) safeSave(); });
  qs('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !battle.active) closeModal(); });
  if (elapsed !== null) {
    const raids = simulateRaids(elapsed);
    if (raids.length) openRaidReport(raids);
    else if (elapsed > 60000) toast(`¡Bienvenido de vuelta! Tu pueblo produjo durante ${fmtTime(Math.min(elapsed / 1000, CONFIG.offlineMaxHours * 3600))}`, 'good');
  }
  saveGame();
  qs('#loading')?.remove();
  requestAnimationFrame(frame);
}

boot();

})();

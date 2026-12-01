// data.js — TODOS los números del juego. Ajusta aquí el balance sin tocar la lógica.
// Las fórmulas están explicadas en docs/DISEÑO.md.

export const CONFIG = {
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
export const SCALE = {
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

export const RESOURCES = {
  gold: { name: 'Oro', icon: '🪙', color: '#f5c542' },
  food: { name: 'Comida', icon: '🍖', color: '#e8734a' },
  wood: { name: 'Madera', icon: '🪵', color: '#a0703c' },
  gems: { name: 'Gemas', icon: '💎', color: '#4fc3f7' },
};

export const BUILD_CATEGORIES = [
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
export const BUILDINGS = {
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
export const TROOPS = {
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
export const MISSIONS = [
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
export const TUTORIAL_STEPS = [
  { title: '¡Bienvenido a Fortaleza Viva!', text: 'Tu pueblo necesita comida. Pulsa <b>Construir</b> y coloca una <b>Granja</b>.', stat: 'count:farm', target: 1, highlight: 'btnBuild' },
  { title: 'Recoge recursos', text: 'Cuando un edificio muestra una burbuja, tócalo para recoger lo producido. ¡Prueba con la Mina!', stat: 'collects', target: 1, highlight: null },
  { title: 'Prepara un ejército', text: 'Construye un <b>Cuartel</b> (puedes acelerarlo con gemas tocándolo).', stat: 'count:barracks', target: 1, highlight: 'btnBuild' },
  { title: 'Entrena tropas', text: 'Abre <b>Ejército</b> y entrena al menos <b>3 tropas</b>.', stat: 'trained', target: 3, highlight: 'btnArmy' },
  { title: '¡Al ataque!', text: 'Pulsa <b>Atacar</b>, elige una base y toca el mapa para desplegar tus tropas.', stat: 'attacks', target: 1, highlight: 'btnAttack' },
];

/** Nombres inventados para el ranking y los atacantes. */
export const FAKE_NAMES = [
  'Barón Pimentón', 'Duquesa Rábano', 'Sir Bigotes', 'Capitana Nube', 'El Gran Quesote',
  'Lady Ciruela', 'Conde Calcetín', 'Maese Turrón', 'Reina Pepinilla', 'Fray Tostada',
  'Doña Brújula', 'Caballero Mostaza', 'Marquesa Bellota', 'Vizconde Grillo', 'Abuela Tormenta',
];

export const ENEMY_PREFIX = ['Fuerte', 'Castillo', 'Bastión', 'Torreón', 'Villa', 'Ciudadela'];
export const ENEMY_SUFFIX = [
  'del Nabo Feroz', 'Pantuflas', 'de los Grillos', 'Ventolera', 'del Queso Azul',
  'Bigotón', 'de la Niebla', 'Cascarrabias', 'del Búho Gruñón', 'Pimienta',
];

// ================= FÓRMULAS DE BALANCE =================

/** Coste para llevar un edificio al nivel indicado: base × 1.6^(nivel−1). */
export function scaledCost(type, level) {
  const out = {};
  for (const [r, v] of Object.entries(BUILDINGS[type].cost)) {
    out[r] = Math.round(v * Math.pow(SCALE.cost, level - 1));
  }
  return out;
}

/** Producción por hora: base × 1.4^(nivel−1). */
export const productionPerHour = (type, level) =>
  Math.round(BUILDINGS[type].rate * Math.pow(SCALE.production, level - 1));

/** Tiempo de construcción/mejora en ms para alcanzar ese nivel. */
export const buildTimeMs = (type, level) =>
  Math.round(BUILDINGS[type].time * 1000 * Math.pow(SCALE.time, level - 1));

/** Vida de un edificio a un nivel. */
export const buildingHp = (type, level) =>
  Math.round(BUILDINGS[type].hp * Math.pow(SCALE.hp, level - 1));

/** Capacidad de recursos que aporta un edificio con "capacity". */
export const buildingCapacity = (type, level) =>
  Math.round(BUILDINGS[type].capacity * Math.pow(SCALE.capacity, level - 1));

/** Capacidad de ejército de un cuartel. */
export const barracksArmyCap = (level) =>
  Math.round(BUILDINGS.barracks.armyCap * Math.pow(SCALE.army, level - 1));

/** Estadísticas de la torre a un nivel. */
export function towerStats(level) {
  const t = BUILDINGS.tower;
  return { damage: t.damage * Math.pow(SCALE.damage, level - 1), range: t.range, fireRate: t.fireRate };
}

/** Estadísticas de una tropa a un nivel (nivel = nivel máximo de cuartel). */
export function troopStats(type, level) {
  const t = TROOPS[type];
  return {
    ...t,
    hp: Math.round(t.hp * Math.pow(SCALE.troopHp, level - 1)),
    damage: t.damage * Math.pow(SCALE.damage, level - 1),
  };
}

/** XP necesaria para pasar del nivel n al n+1. */
export const xpForLevel = (n) => Math.round(100 * Math.pow(SCALE.xp, n - 1));

/** Gemas necesarias para terminar algo que tarda ms milisegundos. */
export const gemsForMs = (ms) => (ms <= 0 ? 0 : Math.max(1, Math.ceil((ms / 60000) * CONFIG.gemsPerMinute)));

/** Máximo de edificios de un tipo según el nivel de Ayuntamiento. */
export const maxCountFor = (type, thLvl) => BUILDINGS[type].maxCount[Math.min(thLvl, 5) - 1];

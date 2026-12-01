// js/bundle.js — GENERADO AUTOMÁTICAMENTE por tools/bundle.mjs. No lo edites a mano.
// Es el mismo código que los módulos de js/, unido para funcionar al abrir index.html con doble clic.
(function () {
'use strict';
const __mods = {};

// ===== data.js =====
__mods["data.js"] = (function () {
// data.js — TODOS los nombres y números del juego. Ajusta aquí el balance sin tocar la lógica.
// Ambientación: base militar contra una invasión de monstruos mutantes, ciborgs y robots (sin magia).
// Las fórmulas están explicadas en docs/DISEÑO.md.

const CONFIG = {
  gridSize: 30, tileW: 64, tileH: 32,
  worldBorder: 9,          // casillas de terreno decorativo alrededor de la base
  parcelSize: 10,          // la base se divide en 3×3 parcelas de 10×10
  parcelsStart: [4, 5],    // parcelas abiertas al empezar (índice = fila × 3 + columna)
  parcelCost: { money: 400, metal: 300 },
  parcelCostScale: 1.8,    // cada parcela despejada encarece la siguiente
  saveIntervalMs: 10000,
  offlineMaxHours: 8,
  maxBuildingLevel: 5,
  builders: 2,             // obras simultáneas (barreras y decoración no ocupan ingeniero)
  bufferHours: 8,
  readyFraction: 0.02,
  attackSeconds: 180,
  sellRefund: 0.5,
  creditsPerMinute: 1,
  raidMinMinutes: 20,
  dayLengthMin: 10,        // duración de un ciclo día/noche en minutos reales
  startResources: { money: 600, rations: 400, metal: 600, credits: 40 },
};

/** Multiplicadores de escalado por nivel. */
const SCALE = {
  cost: 1.6, production: 1.4, hp: 1.35, damage: 1.25, troopHp: 1.2,
  time: 2.2, capacity: 1.5, army: 1.3, xp: 1.45,
};

const RESOURCES = {
  money: { name: 'Dinero', color: '#5fbf4a' },
  rations: { name: 'Raciones', color: '#e8913a' },
  metal: { name: 'Metal', color: '#9fb4c2' },
  credits: { name: 'Créditos', color: '#38c4f0' },
};

const BUILD_CATEGORIES = [
  { id: 'base', name: 'Mando' },
  { id: 'recursos', name: 'Recursos' },
  { id: 'ejercito', name: 'Ejército' },
  { id: 'defensa', name: 'Defensa' },
  { id: 'apoyo', name: 'Apoyo' },
  { id: 'decor', name: 'Decoración' },
];

/** Edificios. maxCount[i] = cuántos se pueden tener con Cuartel General nivel i+1. height = altura en px. */
const BUILDINGS = {
  hq: {
    name: 'Cuartel General', category: 'base', size: 3, height: 54, cost: { money: 400, metal: 400 },
    time: 40, hp: 1600, capacity: 1000, xp: 40, reqLevel: 1, maxCount: [1, 1, 1, 1, 1],
    reqPlayerLevelByHQ: [1, 2, 4, 6, 9],
    desc: 'Centro de mando. Su nivel limita el nivel y la cantidad del resto de edificios.',
  },
  hydro: {
    name: 'Cultivo hidropónico', category: 'recursos', size: 2, height: 26, cost: { money: 60, metal: 40 },
    time: 10, hp: 400, produces: 'rations', rate: 300, xp: 8, reqLevel: 1, maxCount: [2, 3, 4, 5, 6],
    desc: 'Invernadero blindado que produce raciones para la tropa.',
  },
  supply: {
    name: 'Centro de suministros', category: 'recursos', size: 2, height: 30, cost: { rations: 60, metal: 60 },
    time: 15, hp: 400, produces: 'money', rate: 240, xp: 8, reqLevel: 1, maxCount: [2, 3, 4, 5, 6],
    desc: 'Recibe envíos del Alto Mando. Genera dinero.',
  },
  foundry: {
    name: 'Fundición de metal', category: 'recursos', size: 2, height: 34, cost: { money: 60, rations: 40 },
    time: 12, hp: 400, produces: 'metal', rate: 270, xp: 8, reqLevel: 1, maxCount: [2, 3, 4, 5, 6],
    desc: 'Funde chatarra de la invasión y la convierte en metal útil.',
  },
  depot: {
    name: 'Silo blindado', category: 'recursos', size: 2, height: 40, cost: { money: 150, metal: 200 },
    time: 20, hp: 700, capacity: 1500, xp: 12, reqLevel: 2, maxCount: [1, 2, 2, 3, 4],
    desc: 'Aumenta la capacidad máxima de dinero, raciones y metal.',
  },
  training: {
    name: 'Campo de entrenamiento', category: 'ejercito', size: 3, height: 24, cost: { money: 200, metal: 150 },
    time: 20, hp: 800, armyCap: 15, xp: 15, reqLevel: 1, maxCount: [1, 1, 2, 2, 3],
    desc: 'Entrena tropas. Cada campo suma capacidad de ejército y velocidad de entrenamiento.',
  },
  robotworks: {
    name: 'Taller de robots', category: 'ejercito', size: 3, height: 40, cost: { money: 350, metal: 400 },
    time: 40, hp: 900, xp: 20, reqLevel: 3, maxCount: [0, 1, 1, 1, 1],
    desc: 'Ensambla Tanques. Necesario para entrenarlos.',
  },
  helipad: {
    name: 'Helipuerto', category: 'apoyo', size: 3, height: 8, cost: { money: 300, metal: 250 },
    time: 35, hp: 700, xp: 18, reqLevel: 3, maxCount: [0, 1, 1, 1, 1], airstrike: 180,
    desc: 'Permite entrenar Drones artilleros y pedir un bombardeo por ataque.',
  },
  turret: {
    name: 'Torreta', category: 'defensa', size: 2, height: 30, cost: { money: 250, metal: 150 },
    time: 25, hp: 700, defense: true, xp: 15, reqLevel: 2, maxCount: [1, 2, 3, 4, 5],
    weaponByLevel: ['mg', 'mg', 'missile', 'missile', 'laser'],
    desc: 'Nivel 1-2 ametralladora, 3-4 lanzamisiles y 5 láser. Dispara a la tropa más cercana.',
  },
  barrier: {
    name: 'Barrera', category: 'defensa', size: 1, height: 18, cost: { money: 15 }, time: 2,
    noBuilder: true, repeat: true, hp: 500, xp: 1, reqLevel: 2, maxCount: [10, 25, 40, 55, 70],
    desc: 'Concreto y sacos de arena. Frena a la infantería; los Tanques la aplastan.',
  },
  radar: {
    name: 'Radar', category: 'apoyo', size: 2, height: 30, cost: { money: 220, metal: 180 },
    time: 30, hp: 500, xp: 14, reqLevel: 3, maxCount: [0, 1, 1, 2, 2], lootBonus: 0.05,
    desc: 'Localiza depósitos enemigos: +5 % de botín por nivel y mejora la defensa.',
  },
  lab: {
    name: 'Laboratorio', category: 'apoyo', size: 2, height: 32, cost: { money: 300, rations: 200 },
    time: 35, hp: 500, xp: 16, reqLevel: 4, maxCount: [0, 0, 1, 1, 1], dmgBonus: 0.04,
    desc: 'Investiga armamento: +4 % de daño de tus tropas por nivel.',
  },
  generator: {
    name: 'Generador', category: 'apoyo', size: 2, height: 34, cost: { money: 200, metal: 220 },
    time: 30, hp: 500, xp: 14, reqLevel: 3, maxCount: [0, 1, 2, 2, 3], prodBonus: 0.05,
    desc: 'Energía para la base: +5 % de producción por nivel (máx. +50 %).',
  },
  sandbags: { name: 'Sacos de arena', category: 'decor', size: 1, height: 12, decor: true, cost: { money: 20 }, time: 1, noBuilder: true, repeat: true, hp: 50, xp: 3, reqLevel: 1, maxCount: [15, 20, 25, 30, 40], desc: 'Decoración. Pequeño bono de XP.' },
  flag: { name: 'Bandera', category: 'decor', size: 1, height: 40, decor: true, cost: { rations: 15 }, time: 1, noBuilder: true, repeat: true, hp: 50, xp: 2, reqLevel: 1, maxCount: [15, 20, 25, 30, 40], desc: 'Decoración. Pequeño bono de XP.' },
  antenna: { name: 'Antena', category: 'decor', size: 1, height: 56, decor: true, cost: { money: 40 }, time: 1, noBuilder: true, hp: 50, xp: 4, reqLevel: 2, maxCount: [3, 5, 8, 10, 12], desc: 'Decoración con luz parpadeante. Bono de XP.' },
  tent: { name: 'Carpa', category: 'decor', size: 2, height: 22, decor: true, cost: { money: 60 }, time: 2, noBuilder: true, hp: 50, xp: 6, reqLevel: 1, maxCount: [4, 6, 8, 10, 12], desc: 'Carpa de campaña. Bono de XP.' },
  container: { name: 'Contenedor', category: 'decor', size: 1, height: 22, decor: true, cost: { metal: 40 }, time: 1, noBuilder: true, repeat: true, hp: 50, xp: 4, reqLevel: 2, maxCount: [6, 10, 14, 18, 24], desc: 'Contenedor de carga. Bono de XP.' },
  jeep: { name: 'Jeep', category: 'decor', size: 1, height: 18, decor: true, cost: { money: 300 }, time: 5, noBuilder: true, hp: 50, xp: 20, reqLevel: 4, maxCount: [1, 1, 2, 2, 3], desc: 'Un jeep reluciente. Gran bono de XP.' },
};

/** Estadísticas de la torreta por arma. */
const TURRET_WEAPONS = {
  mg: { name: 'Ametralladora', damage: 9, fireRate: 3, range: 6, splash: 0 },
  missile: { name: 'Lanzamisiles', damage: 40, fireRate: 0.6, range: 7, splash: 1.1 },
  laser: { name: 'Láser', damage: 30, fireRate: 1.5, range: 7.5, splash: 0 },
};

/**
 * Tropas propias. bonus = multiplicador de daño contra un tipo, 'barrier' o 'building'.
 * Piedra-papel-tijera: Soldado > Francotirador > Dron > Soldado; el Tanque abre camino.
 */
const TROOPS = {
  soldier: {
    name: 'Soldado', cost: { rations: 30 }, timeSec: 6, hp: 110, damage: 12, range: 2.2, speed: 1.3,
    attackRate: 1.2, housing: 1, req: { training: 1 }, projectile: 'bullet', bonus: { sniper: 1.6, chispa: 1.3 },
    desc: 'Equilibrado, rifle de asalto. Fuerte contra Francotiradores.',
  },
  sniper: {
    name: 'Francotirador', cost: { rations: 35, money: 15 }, timeSec: 8, hp: 50, damage: 26, range: 5, speed: 1.2,
    attackRate: 0.6, housing: 1, req: { training: 2 }, projectile: 'bullet', bonus: { drone: 1.6, tank: 1.2, zangano: 1.6 },
    desc: 'Largo alcance, frágil. Derriba Drones y unidades aéreas.',
  },
  tank: {
    name: 'Tanque', cost: { rations: 120, money: 60 }, timeSec: 15, hp: 650, damage: 34, range: 3, speed: 0.7,
    attackRate: 0.5, housing: 4, req: { robotworks: 1 }, projectile: 'shell', splash: 0.6, prefersDefense: true,
    crushesBarriers: true, bonus: { barrier: 3, building: 1.3 }, desc: 'Blindado y lento. Aplasta barreras y va a por las torretas.',
  },
  drone: {
    name: 'Dron artillero', cost: { rations: 90, money: 80 }, timeSec: 20, hp: 80, damage: 24, range: 2.6, speed: 1.6,
    attackRate: 0.7, housing: 3, req: { helipad: 1 }, projectile: 'grenade', splash: 1.3, air: true,
    bonus: { soldier: 1.6, brutus: 1.3 }, desc: 'Vuela sobre las barreras y suelta granadas de área. Fuerte contra grupos.',
  },
};

/**
 * Invasores (defensores de los campamentos enemigos). body: 'organic' se desintegra; 'robot'/'cyborg' explota.
 * target: prioridad de objetivo (ver combat-ai.js). minLevel: nivel de campamento desde el que aparece.
 */
const ENEMIES = {
  brutus: { name: 'Brutus', body: 'organic', hp: 520, damage: 30, range: 0.9, speed: 0.75, attackRate: 0.7, size: 1.5, target: 'heaviest', minLevel: 2, desc: 'Mutante enorme con placas y colmillos. Carga contra lo más pesado.' },
  chispa: { name: 'Chispa', body: 'cyborg', hp: 60, damage: 9, range: 0.8, speed: 2.4, attackRate: 2, size: 0.7, target: 'fragile', minLevel: 1, desc: 'Ciborg diminuto con ojo láser. Rápido y frágil, busca a los frágiles.' },
  lanzarrocas: { name: 'Lanzarrocas', body: 'robot', hp: 160, damage: 22, range: 4, speed: 0.9, attackRate: 0.6, size: 1.1, projectile: 'plasma', target: 'nearest', minLevel: 1, desc: 'Robot con cañón de plasma en el hombro.' },
  zangano: { name: 'Zángano', body: 'robot', hp: 90, damage: 12, range: 2.5, speed: 1.8, attackRate: 1, size: 0.9, air: true, projectile: 'bullet', target: 'air', minLevel: 3, desc: 'Dron insecto volador. Ignora barreras y caza a tus drones.' },
  elite: { name: 'Ciborg Élite', body: 'cyborg', hp: 220, damage: 26, range: 3.2, speed: 1, attackRate: 0.5, size: 1.1, splash: 1.2, projectile: 'grenade', target: 'cluster', minLevel: 4, desc: 'Mitad carne, mitad metal. Lanza granadas a los grupos.' },
  titan: { name: 'Titán Mecánico', body: 'robot', hp: 6000, damage: 60, range: 3.5, speed: 0.45, attackRate: 0.5, size: 3, splash: 1.6, projectile: 'plasma', target: 'strongest', boss: true, minLevel: 99, desc: 'Jefe final. Robot gigante con barra de vida propia.' },
};

/** Personajes de los diálogos (retratos dibujados por código en render/icons.js). */
const CHARACTERS = {
  brava: { name: 'Coronela Brava', side: 'left' },
  patata: { name: 'Cabo Patata', side: 'right' },
  titan: { name: 'Titán Mecánico (radio)', side: 'right' },
};

/** Campaña PvE: campamentos invasores con historia. */
const CAMPAIGN = [
  { name: 'Aterrizaje forzoso', level: 1, seed: 101,
    intro: [['brava', 'Comandante, cayeron cápsulas al otro lado del río. ¡Algo se mueve dentro!'], ['patata', 'Seguro son repartidores de pizza, mi coronela.']],
    outro: [['patata', 'No eran pizzas. Eran ciborgs. Y no traían cambio.']] },
  { name: 'La granja de chatarra', level: 2, seed: 202,
    intro: [['brava', 'Los invasores funden nuestros tractores para hacer robots.'], ['patata', '¡Mi tractor Manolo no!']],
    outro: [['brava', 'Buen trabajo. Recuperamos el metal… y a Manolo, más o menos.']] },
  { name: 'Mutantes en la niebla', level: 3, seed: 303,
    intro: [['patata', 'Coronela, hay algo grande con colmillos mirándome.'], ['brava', 'Es un Brutus. No lo mires a los ojos. Ni a los colmillos.']],
    outro: [['patata', 'Pesaba tres toneladas y olía a calcetín.']] },
  { name: 'Zumbido en el cielo', level: 4, seed: 404,
    intro: [['brava', 'Zánganos voladores. Las barreras no los paran.'], ['patata', 'Traje matamoscas. Muy grande.']],
    outro: [['brava', 'Cielo despejado. Buen tiro, francotiradores.']] },
  { name: 'Fábrica de ciborgs', level: 5, seed: 505,
    intro: [['brava', 'Aquí ensamblan a los Ciborgs Élite. Destrúyela.'], ['patata', '¿Tienen comedor? Pregunto por un amigo.']],
    outro: [['patata', 'No tenían comedor. Pura eficiencia malvada.']] },
  { name: 'Puente del río', level: 6, seed: 606,
    intro: [['brava', 'Si tomamos el puente, cortamos sus suministros.'], ['patata', 'Yo cruzo primero… después de usted.']],
    outro: [['brava', 'Puente asegurado. Los invasores se quedan sin tornillos.']] },
  { name: 'La antena del mal', level: 7, seed: 707,
    intro: [['titan', 'HUMANOS. ESTA FRECUENCIA ES NUESTRA. RÍNDANSE.'], ['patata', 'Coronela, el robot grande nos habla. ¿Le cuelgo?']],
    outro: [['brava', 'Antena caída. Ya no pueden coordinar las oleadas.']] },
  { name: 'Colmena mutante', level: 8, seed: 808,
    intro: [['brava', 'Aquí nacen los Brutus. Llevad todo lo que tengáis.'], ['patata', 'Llevo un bocadillo. ¿Cuenta?']],
    outro: [['patata', 'Colmena limpia. El bocadillo sobrevivió.']] },
  { name: 'Puesto de la nave nodriza', level: 9, seed: 909,
    intro: [['titan', 'LA NAVE NODRIZA OS OBSERVA, PEQUEÑOS SACOS DE CARNE.'], ['brava', 'Que observe. Así aprende.']],
    outro: [['brava', 'Último puesto antes del Titán. Preparad la artillería.']] },
  { name: 'El Titán Mecánico', level: 10, seed: 1010, boss: true,
    intro: [['titan', 'SOY EL TITÁN. MIDO TRES PISOS. TIEMBLEN.'], ['patata', 'Yo mido uno setenta, pero tengo actitud.'], ['brava', '¡Fuego a discreción!']],
    outro: [['brava', 'El Titán cayó. La Tierra os lo agradece, Comandante.'], ['patata', '¿Ahora sí hay pizza?']] },
];

/** Misiones/logros con recompensa en créditos. */
const MISSIONS = [
  { id: 'm1', name: 'Primera cosecha', desc: 'Construye 1 Cultivo hidropónico', stat: 'count:hydro', target: 1, credits: 5 },
  { id: 'm2', name: 'Manos a la obra', desc: 'Termina 5 construcciones', stat: 'built', target: 5, credits: 5 },
  { id: 'm3', name: 'Presupuesto aprobado', desc: 'Recoge 1.000 de dinero', stat: 'collected_money', target: 1000, credits: 8 },
  { id: 'm4', name: 'Rancho para todos', desc: 'Recoge 2.000 raciones', stat: 'collected_rations', target: 2000, credits: 8 },
  { id: 'm5', name: 'Reclutamiento', desc: 'Entrena 10 tropas', stat: 'trained', target: 10, credits: 8 },
  { id: 'm6', name: 'Bautismo de fuego', desc: 'Gana tu primer ataque', stat: 'wins', target: 1, credits: 10 },
  { id: 'm7', name: 'Operación perfecta', desc: 'Consigue 3 estrellas en un ataque', stat: 'perfect', target: 1, credits: 15 },
  { id: 'm8', name: 'Decorador de búnker', desc: 'Coloca 5 decoraciones', stat: 'decor', target: 5, credits: 5 },
  { id: 'm9', name: 'Mejor que nunca', desc: 'Mejora edificios 5 veces', stat: 'upgrades', target: 5, credits: 10 },
  { id: 'm10', name: 'Perímetro seguro', desc: 'Ten 2 Torretas', stat: 'count:turret', target: 2, credits: 10 },
  { id: 'm11', name: 'Base próspera', desc: 'Sube el Cuartel General a nivel 3', stat: 'hq', target: 3, credits: 20 },
  { id: 'm12', name: 'Veterano', desc: 'Alcanza el nivel 5 de jugador', stat: 'level', target: 5, credits: 15 },
  { id: 'm13', name: 'Demoledor', desc: 'Destruye 50 estructuras invasoras', stat: 'destroyed', target: 50, credits: 15 },
  { id: 'm14', name: 'Azote de la invasión', desc: 'Gana 10 ataques', stat: 'wins', target: 10, credits: 25 },
  { id: 'm15', name: 'Terreno ganado', desc: 'Despeja 2 parcelas nuevas', stat: 'parcels', target: 2, credits: 10 },
  { id: 'm16', name: 'Cazatitanes', desc: 'Completa la campaña', stat: 'campaign', target: 10, credits: 50 },
];

/** Tutorial de 5 pasos: avanza cuando statValue(stat) >= target. */
const TUTORIAL_STEPS = [
  { title: '¡Bienvenido, Comandante!', text: 'La tropa tiene hambre. Pulsa <b>Construir</b> y coloca un <b>Cultivo hidropónico</b>.', stat: 'count:hydro', target: 1, highlight: 'btnBuild' },
  { title: 'Recoge recursos', text: 'Cuando un edificio muestra una burbuja, tócalo para recoger. ¡Prueba con el Centro de suministros!', stat: 'collects', target: 1, highlight: null },
  { title: 'Prepara un ejército', text: 'Construye un <b>Campo de entrenamiento</b> (tócalo para acelerarlo con créditos).', stat: 'count:training', target: 1, highlight: 'btnBuild' },
  { title: 'Entrena tropas', text: 'Abre <b>Ejército</b> y entrena al menos <b>3 Soldados</b>.', stat: 'trained', target: 3, highlight: 'btnArmy' },
  { title: '¡Contraataque!', text: 'Pulsa <b>Atacar</b>, elige el primer capítulo de la campaña y toca el mapa para desplegar.', stat: 'attacks', target: 1, highlight: 'btnAttack' },
];

/** Consejos con humor para la pantalla de carga. */
const LOADING_TIPS = [
  'Los Tanques aplastan barreras. Los Soldados las rodean quejándose.',
  'Un Brutus pesa tres toneladas. Dos y media son mal humor.',
  'Los Zánganos ignoran las barreras, pero no a los Francotiradores.',
  'Recoge recursos a menudo: los silos no se vacían solos.',
  'El Cabo Patata asegura que el Radar capta la radio deportiva.',
  'De noche se encienden las luces de la base. Los mosquitos lo agradecen.',
];

/** Nombres inventados para el ranking y los atacantes simulados. */
const FAKE_NAMES = [
  'Sargento Pimentón', 'Mayor Rábano', 'Capitán Bigotes', 'Teniente Nube', 'General Quesote',
  'Cabo Ciruela', 'Coronel Calcetín', 'Brigadier Turrón', 'Comandante Pepinillo', 'Soldado Tostada',
  'Almirante Brújula', 'Teniente Mostaza', 'Capitana Bellota', 'Sargento Grillo', 'Mayor Tormenta',
];

const ENEMY_PREFIX = ['Campamento', 'Puesto', 'Colmena', 'Nido', 'Fortín', 'Base'];
const ENEMY_SUFFIX = [
  'Tornillo Oxidado', 'Baba Verde', 'Chatarra Feroz', 'Antena Torcida', 'Colmillo Sucio',
  'Ojo Rojo', 'Tuerca Loca', 'Mutante Gruñón', 'Cráter Humeante', 'Pistón Roto',
];

// ================= FÓRMULAS DE BALANCE =================

/** Coste para llevar un edificio al nivel indicado: base × 1.6^(nivel−1). */
function scaledCost(type, level) {
  const out = {};
  for (const [r, v] of Object.entries(BUILDINGS[type].cost)) out[r] = Math.round(v * Math.pow(SCALE.cost, level - 1));
  return out;
}

/** Producción por hora base (sin bonos): base × 1.4^(nivel−1). */
const productionPerHour = (type, level) => Math.round(BUILDINGS[type].rate * Math.pow(SCALE.production, level - 1));

const buildTimeMs = (type, level) => Math.round(BUILDINGS[type].time * 1000 * Math.pow(SCALE.time, level - 1));
const buildingHp = (type, level) => Math.round(BUILDINGS[type].hp * Math.pow(SCALE.hp, level - 1));
const buildingCapacity = (type, level) => Math.round(BUILDINGS[type].capacity * Math.pow(SCALE.capacity, level - 1));
const trainingArmyCap = (level) => Math.round(BUILDINGS.training.armyCap * Math.pow(SCALE.army, level - 1));

/** Arma y estadísticas de una torreta a un nivel. */
function turretStats(level) {
  const kind = BUILDINGS.turret.weaponByLevel[Math.min(level, 5) - 1];
  const w = TURRET_WEAPONS[kind];
  return { kind, ...w, damage: w.damage * Math.pow(SCALE.damage, level - 1) };
}

/** Estadísticas de una tropa propia o invasora a un nivel. */
function troopStats(type, level, dmgBonus = 0) {
  const t = TROOPS[type] || ENEMIES[type];
  return {
    ...t, type,
    hp: Math.round(t.hp * Math.pow(SCALE.troopHp, level - 1)),
    damage: t.damage * Math.pow(SCALE.damage, level - 1) * (1 + dmgBonus),
  };
}

const xpForLevel = (n) => Math.round(100 * Math.pow(SCALE.xp, n - 1));
const creditsForMs = (ms) => (ms <= 0 ? 0 : Math.max(1, Math.ceil((ms / 60000) * CONFIG.creditsPerMinute)));
const maxCountFor = (type, hqLvl) => BUILDINGS[type].maxCount[Math.min(hqLvl, 5) - 1];

/** Coste de despejar la siguiente parcela. */
function parcelCost(unlockedCount) {
  const k = Math.pow(CONFIG.parcelCostScale, Math.max(0, unlockedCount - CONFIG.parcelsStart.length));
  const out = {};
  for (const [r, v] of Object.entries(CONFIG.parcelCost)) out[r] = Math.round(v * k);
  return out;
}

return { CONFIG, SCALE, RESOURCES, BUILD_CATEGORIES, BUILDINGS, TURRET_WEAPONS, TROOPS, ENEMIES, CHARACTERS, CAMPAIGN, MISSIONS, TUTORIAL_STEPS, LOADING_TIPS, FAKE_NAMES, ENEMY_PREFIX, ENEMY_SUFFIX, scaledCost, productionPerHour, buildTimeMs, buildingHp, buildingCapacity, trainingArmyCap, turretStats, troopStats, xpForLevel, creditsForMs, maxCountFor, parcelCost };
})();

// ===== utils.js =====
__mods["utils.js"] = (function () {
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

return { clamp, lerp, dist, on, emit, fmt, fmtTime, mulberry32, randInt, pick, Ease, tween, updateTweens, qs, el, shade };
})();

// ===== state.js =====
__mods["state.js"] = (function () {
// state.js — Estado global, consultas comunes, guardado/carga y MIGRACIÓN de partidas antiguas.
const { CONFIG, BUILDINGS, TROOPS, xpForLevel, buildingCapacity, trainingArmyCap } = __mods["data.js"];
const { emit } = __mods["utils.js"];

const SAVE_KEY = 'fortalezaViva.save.v1'; // se mantiene la clave para encontrar las partidas antiguas
const SAVE_VERSION = 2;

/** Estado persistente. Se reemplaza su contenido, nunca la referencia. */
const state = {};

/** Estado de sesión (no se guarda). */
const session = { mode: 'home', selectedId: null, ghost: null, attackTab: 'campaign', airstrikeArmed: false };

function freshState() {
  const now = Date.now();
  return {
    version: SAVE_VERSION, createdAt: now, lastSave: now,
    player: { level: 1, xp: 0, trophies: 0 },
    res: { ...CONFIG.startResources },
    buildings: [], nextId: 1,
    army: { soldier: 0, sniper: 0, tank: 0, drone: 0 },
    trainQueue: [],
    stats: {
      built: 0, upgrades: 0, decor: 0, collects: 0, collected_money: 0, collected_rations: 0,
      collected_metal: 0, trained: 0, attacks: 0, wins: 0, perfect: 0, destroyed: 0, parcels: 0,
    },
    claimed: {},
    tutorial: { step: 0, done: false },
    campaign: 1,          // dificultad de los rivales procedurales
    campaignDone: 0,      // capítulos de campaña completados
    parcels: Array.from({ length: 9 }, (_, i) => CONFIG.parcelsStart.includes(i)),
    mapSeed: Math.floor(Math.random() * 1e9),
    enemySeed: Math.floor(Math.random() * 1e9),
    settings: { sound: true },
  };
}

function replaceState(obj) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, obj);
}

function addBuildingRaw(type, x, y, level = 1) {
  const b = { id: state.nextId++, type, x, y, level, stored: 0, build: null };
  state.buildings.push(b);
  return b;
}

/** Partida nueva con la base inicial dentro de las parcelas abiertas. */
function newGame() {
  replaceState(freshState());
  addBuildingRaw('hq', 13, 13);
  addBuildingRaw('supply', 17, 14).stored = 150;
  [[11, 17], [12, 17], [16, 11]].forEach(([x, y]) => addBuildingRaw('sandbags', x, y));
  addBuildingRaw('flag', 12, 12);
  addBuildingRaw('tent', 21, 16);
  addBuildingRaw('container', 24, 12);
}

// ================= MIGRACIÓN =================

/** Tablas de conversión de la versión 1 (fantasía medieval) a la 2 (militar). */
const V1_TYPES = { townhall: 'hq', farm: 'hydro', mine: 'supply', sawmill: 'foundry', storage: 'depot', barracks: 'training', tower: 'turret', wall: 'barrier', tree: 'sandbags', flowers: 'flag', fountain: 'jeep' };
const V1_RES = { gold: 'money', food: 'rations', wood: 'metal', gems: 'credits' };
const V1_TROOPS = { warrior: 'soldier', archer: 'sniper', giant: 'tank', mage: 'drone' };

const renameKeys = (obj, table) => Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [table[k] || k, v]));

/** Convierte una partida v1 al formato v2. No toca partidas que ya son v2. */
function migrateV1(d) {
  if ((d.version || 1) >= 2) return d;
  const out = { ...d, version: 2 };
  out.buildings = (d.buildings || []).map((b) => ({ ...b, type: V1_TYPES[b.type] || b.type }));
  out.res = renameKeys(d.res, V1_RES);
  out.army = renameKeys(d.army, V1_TROOPS);
  out.trainQueue = (d.trainQueue || []).map((q) => ({ ...q, type: V1_TROOPS[q.type] || q.type }));
  out.stats = renameKeys(d.stats, { collected_gold: 'collected_money', collected_food: 'collected_rations', collected_wood: 'collected_metal' });
  // Se abren las parcelas que ya tenían edificios para que nada quede bloqueado
  out.parcels = Array.from({ length: 9 }, (_, i) => CONFIG.parcelsStart.includes(i));
  for (const b of out.buildings) {
    const s = BUILDINGS[b.type]?.size || 1;
    for (let x = b.x; x < b.x + s; x++) for (let y = b.y; y < b.y + s; y++) out.parcels[parcelIndex(x, y)] = true;
  }
  out.campaignDone = 0;
  return out;
}

/** Índice de parcela de una casilla. */
const parcelIndex = (x, y) => Math.floor(y / CONFIG.parcelSize) * 3 + Math.floor(x / CONFIG.parcelSize);

/** Completa campos que falten. */
function fillDefaults(d) {
  const base = freshState();
  return {
    ...base, ...d,
    player: { ...base.player, ...d.player }, res: { ...base.res, ...d.res },
    army: { ...base.army, ...d.army }, stats: { ...base.stats, ...d.stats },
    settings: { ...base.settings, ...d.settings }, tutorial: { ...base.tutorial, ...d.tutorial },
    trainQueue: Array.isArray(d.trainQueue) ? d.trainQueue.filter((q) => TROOPS[q.type]) : [],
    claimed: d.claimed || {},
    parcels: Array.isArray(d.parcels) && d.parcels.length === 9 ? d.parcels : base.parcels,
  };
}

function validShape(d) {
  return d && typeof d === 'object' && Array.isArray(d.buildings) && d.res && d.player;
}

/** Migra y valida; devuelve null si el objeto no es una partida usable. */
function prepare(d) {
  if (!validShape(d)) return null;
  const m = fillDefaults(migrateV1(d));
  m.buildings = m.buildings.filter((b) => BUILDINGS[b.type] && Number.isFinite(b.x) && Number.isFinite(b.y));
  for (const k of Object.keys(m.army)) if (!TROOPS[k]) delete m.army[k];
  return m;
}

// ================= GUARDADO =================

function saveGame() {
  if (!state.player) return;
  state.lastSave = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { console.warn('No se pudo guardar la partida:', e); }
}

/** Carga la partida. Devuelve los ms desde el último guardado, o null si no hay. */
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const m = prepare(data);
    if (!m) return null;
    replaceState(m);
    return Math.max(0, Date.now() - (data.lastSave || Date.now()));
  } catch (e) {
    console.warn('Partida guardada dañada, se empieza de cero.', e);
    return null;
  }
}

const exportSave = () => JSON.stringify(state, null, 2);

function importSave(text) {
  const m = prepare(JSON.parse(text));
  if (!m) throw new Error('El archivo no es una partida de Fortaleza Viva.');
  replaceState(m);
  saveGame();
}

const wipeSave = () => localStorage.removeItem(SAVE_KEY);

// ================= CONSULTAS =================

function hqLevel() {
  const hq = state.buildings.find((b) => b.type === 'hq');
  return hq ? Math.max(1, hq.level) : 1;
}

const countType = (type) => state.buildings.filter((b) => b.type === type).length;
const completedOf = (type) => state.buildings.filter((b) => b.type === type && b.level > 0);
/** Nivel más alto de un tipo de edificio terminado (0 si no hay). */
const bestLevelOf = (type) => completedOf(type).reduce((m, b) => Math.max(m, b.level), 0);

/** Suma de niveles de los edificios de un tipo con un bono (generador, radar...). */
const levelSum = (type) => completedOf(type).reduce((s, b) => s + b.level, 0);
const productionBonus = () => Math.min(0.5, levelSum('generator') * BUILDINGS.generator.prodBonus);
const lootBonus = () => levelSum('radar') * BUILDINGS.radar.lootBonus;
const troopDamageBonus = () => bestLevelOf('lab') * BUILDINGS.lab.dmgBonus;

function capacity(res) {
  if (res === 'credits') return Infinity;
  return state.buildings
    .filter((b) => b.level > 0 && BUILDINGS[b.type].capacity)
    .reduce((sum, b) => sum + buildingCapacity(b.type, b.level), 0);
}

const canAfford = (cost) => Object.entries(cost).every(([r, v]) => (state.res[r] || 0) >= v);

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

function addXp(n) {
  const p = state.player;
  p.xp += Math.round(n);
  while (p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    state.res.credits += 3;
    emit('levelup', p.level);
  }
  emit('xp');
}

function incStat(key, n = 1) {
  state.stats[key] = (state.stats[key] || 0) + n;
  emit('stats');
}

function statValue(key) {
  if (key.startsWith('count:')) return countType(key.slice(6));
  if (key === 'hq') return hqLevel();
  if (key === 'level') return state.player.level;
  if (key === 'campaign') return state.campaignDone;
  return state.stats[key] || 0;
}

function armyHousing() {
  let h = 0;
  for (const [t, n] of Object.entries(state.army)) h += (TROOPS[t]?.housing || 0) * n;
  for (const q of state.trainQueue) h += TROOPS[q.type].housing;
  return h;
}

const armyCapacity = () => completedOf('training').reduce((s, b) => s + trainingArmyCap(b.level), 0);
const armyCount = () => Object.values(state.army).reduce((a, b) => a + b, 0);

return { state, session, addBuildingRaw, newGame, migrateV1, parcelIndex, saveGame, loadGame, exportSave, importSave, wipeSave, hqLevel, countType, completedOf, bestLevelOf, productionBonus, lootBonus, troopDamageBonus, capacity, canAfford, pay, addRes, addXp, incStat, statValue, armyHousing, armyCapacity, armyCount };
})();

// ===== render/isometric.js =====
__mods["render/isometric.js"] = (function () {
// render/isometric.js — Proyección isométrica 2:1, cámara (arrastre, zoom, límites suaves) y sacudida de pantalla.
const { CONFIG } = __mods["data.js"];
const { clamp } = __mods["utils.js"];

const TILE_W = CONFIG.tileW;
const TILE_H = CONFIG.tileH;

/** Tamaño del lienzo en píxeles CSS. */
const view = { w: 800, h: 600, dpr: 1 };

/** Cámara: (x, y) es el punto del mundo en el centro de la pantalla. shake = intensidad de sacudida. */
const camera = { x: 0, y: (CONFIG.gridSize * TILE_H) / 2, zoom: 1, shake: 0, dragging: false };

/** Esquina superior (en el mundo) de la casilla (gx, gy). Acepta decimales. */
function gridToWorld(gx, gy) {
  return { x: ((gx - gy) * TILE_W) / 2, y: ((gx + gy) * TILE_H) / 2 };
}

function worldToGrid(wx, wy) {
  const a = wx / (TILE_W / 2), b = wy / (TILE_H / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

function screenToWorld(sx, sy) {
  return { x: (sx - view.w / 2) / camera.zoom + camera.x, y: (sy - view.h / 2) / camera.zoom + camera.y };
}

function worldToScreen(wx, wy) {
  return { x: (wx - camera.x) * camera.zoom + view.w / 2, y: (wy - camera.y) * camera.zoom + view.h / 2 };
}

function screenToGrid(sx, sy) {
  const w = screenToWorld(sx, sy);
  return worldToGrid(w.x, w.y);
}

function gridToScreen(gx, gy) {
  const w = gridToWorld(gx, gy);
  return worldToScreen(w.x, w.y);
}

/** Casilla entera en el centro de la pantalla. */
function centerTile() {
  const g = worldToGrid(camera.x, camera.y);
  return { x: Math.floor(g.x), y: Math.floor(g.y) };
}

function centerOn(gx, gy) {
  const w = gridToWorld(gx, gy);
  camera.x = w.x;
  camera.y = w.y;
}

/** Rectángulo permitido para el centro de la cámara (base + algo de terreno decorativo). */
function cameraBounds() {
  const n = CONFIG.gridSize, m = 4;
  return {
    minX: (-(n + m) * TILE_W) / 2, maxX: ((n + m) * TILE_W) / 2,
    minY: (-m * TILE_H), maxY: ((n + m) * TILE_H),
  };
}

/** Límite duro (zoom y margen máximo de arrastre). */
function clampCamera() {
  camera.zoom = clamp(camera.zoom, 0.35, 2.2);
  const b = cameraBounds(), over = 200 / camera.zoom;
  camera.x = clamp(camera.x, b.minX - over, b.maxX + over);
  camera.y = clamp(camera.y, b.minY - over, b.maxY + over);
}

/** Límites suaves: si la cámara se pasa del borde, vuelve con suavidad (llamar cada frame). */
function settleCamera(dt) {
  if (camera.dragging) return;
  const b = cameraBounds();
  const k = Math.min(1, dt * 8);
  camera.x += (clamp(camera.x, b.minX, b.maxX) - camera.x) * k;
  camera.y += (clamp(camera.y, b.minY, b.maxY) - camera.y) * k;
  camera.shake = Math.max(0, camera.shake - dt * 30);
}

/** Añade sacudida de cámara (golpes grandes, explosiones, aterrizajes). */
function addShake(amount) {
  camera.shake = Math.min(14, camera.shake + amount);
}

/** Desplazamiento actual por sacudida, en píxeles de pantalla. */
function shakeOffset() {
  if (camera.shake <= 0.05) return { x: 0, y: 0 };
  const t = performance.now() / 16;
  return { x: Math.sin(t * 1.7) * camera.shake, y: Math.cos(t * 2.3) * camera.shake * 0.7 };
}

function resizeView(canvas) {
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.floor(view.w * view.dpr);
  canvas.height = Math.floor(view.h * view.dpr);
  canvas.style.width = view.w + 'px';
  canvas.style.height = view.h + 'px';
}

function defaultZoom() {
  return clamp(Math.min(view.w / 900, view.h / 560), 0.5, 1.2);
}

return { TILE_W, TILE_H, view, camera, gridToWorld, worldToGrid, screenToWorld, worldToScreen, screenToGrid, gridToScreen, centerTile, centerOn, clampCamera, settleCamera, addShake, shakeOffset, resizeView, defaultZoom };
})();

// ===== map.js =====
__mods["map.js"] = (function () {
// map.js — Reglas de la cuadrícula: tamaños, solapes, parcelas bloqueadas y búsqueda de huecos.
const { CONFIG, BUILDINGS, parcelCost } = __mods["data.js"];
const { state, parcelIndex, pay, incStat } = __mods["state.js"];
const { emit } = __mods["utils.js"];

const sizeOf = (type) => BUILDINGS[type].size;

const inBounds = (x, y, s) => x >= 0 && y >= 0 && x + s <= CONFIG.gridSize && y + s <= CONFIG.gridSize;

function rectOverlap(ax, ay, as, bx, by, bs) {
  return ax < bx + bs && bx < ax + as && ay < by + bs && by < ay + as;
}

/** ¿Están todas las casillas del rectángulo en parcelas despejadas? */
function rectUnlocked(x, y, s) {
  for (let i = x; i < x + s; i++) {
    for (let j = y; j < y + s; j++) if (!state.parcels[parcelIndex(i, j)]) return false;
  }
  return true;
}

/**
 * ¿Se puede colocar "type" en (x, y)? ignoreId permite mover un edificio sobre sí mismo.
 * checkParcels = true en la base del jugador (las bases enemigas no tienen parcelas).
 */
function canPlace(list, type, x, y, ignoreId = null, checkParcels = false) {
  const s = sizeOf(type);
  if (!inBounds(x, y, s)) return false;
  if (checkParcels && !rectUnlocked(x, y, s)) return false;
  return !list.some((b) => b.id !== ignoreId && b.alive !== false && rectOverlap(x, y, s, b.x, b.y, sizeOf(b.type)));
}

/** Busca un hueco libre en espiral desde (cx, cy). */
function findFreeSpot(list, type, cx, cy, checkParcels = false) {
  const s = sizeOf(type);
  const sx = Math.round(cx - s / 2), sy = Math.round(cy - s / 2);
  for (let r = 0; r < CONFIG.gridSize; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (canPlace(list, type, sx + dx, sy + dy, null, checkParcels)) return { x: sx + dx, y: sy + dy };
      }
    }
  }
  return null;
}

// ================= PARCELAS =================

const unlockedCount = () => state.parcels.filter(Boolean).length;

/** Coste de la próxima parcela. */
const nextParcelCost = () => parcelCost(unlockedCount());

/** Esquina superior izquierda (en casillas) de una parcela. */
function parcelOrigin(i) {
  return { x: (i % 3) * CONFIG.parcelSize, y: Math.floor(i / 3) * CONFIG.parcelSize };
}

/** Una parcela se puede despejar si está bloqueada y toca a una despejada. */
function parcelUnlockable(i) {
  if (state.parcels[i]) return false;
  const px = i % 3, py = Math.floor(i / 3);
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
    const nx = px + dx, ny = py + dy;
    return nx >= 0 && ny >= 0 && nx < 3 && ny < 3 && state.parcels[ny * 3 + nx];
  });
}

/** Despeja una parcela pagando recursos. Devuelve error o null. */
function unlockParcel(i) {
  if (!parcelUnlockable(i)) return 'Primero despeja una parcela vecina';
  if (!pay(nextParcelCost())) return 'Recursos insuficientes';
  state.parcels[i] = true;
  incStat('parcels');
  emit('parcelUnlocked', i);
  emit('buildings');
  return null;
}

/** Parcela bloqueada que contiene la casilla (x, y), o -1. */
function lockedParcelAt(x, y) {
  if (x < 0 || y < 0 || x >= CONFIG.gridSize || y >= CONFIG.gridSize) return -1;
  const i = parcelIndex(Math.floor(x), Math.floor(y));
  return state.parcels[i] ? -1 : i;
}

return { sizeOf, inBounds, rectUnlocked, canPlace, findFreeSpot, unlockedCount, nextParcelCost, parcelOrigin, parcelUnlockable, unlockParcel, lockedParcelAt };
})();

// ===== render/palette.js =====
__mods["render/palette.js"] = (function () {
// render/palette.js — Paleta limitada (24 colores base) y reglas de estilo del arte por código.
// Estilo: cartoon colorido, contorno oscuro grueso, luz desde arriba-izquierda (cara izquierda clara,
// cara derecha oscura) y sombra proyectada suave. Las variantes claras/oscuras se derivan con shade().
const { shade } = __mods["utils.js"];

const PAL = {
  outline: '#22201c', black: '#2c2c31', white: '#f2f2ea',
  grass: '#79c043', grassDark: '#5a9e34', forest: '#2f7a3b',
  dirt: '#b48a57', sand: '#ecd9a0', rock: '#8e8a84',
  water: '#3d9be0', waterDeep: '#2a6fb5', asphalt: '#53575d',
  concrete: '#cfcac0', metal: '#8ea2ad', metalDark: '#56656e',
  olive: '#6e8a3a', camo: '#4f6b2c', glass: '#86dcf5',
  blue: '#3a7bd5', red: '#d9442e', orange: '#f28b25', yellow: '#f5c542',
  enemy: '#7b2d5c', flesh: '#9fc04a',
};

/** Grosor del contorno en píxeles de mundo (con zoom 1). */
const OUTLINE_W = 2.5;

/** Colores de las tres caras de un volumen a partir de un color base (luz arriba-izquierda). */
function faceColors(base) {
  return { top: shade(base, 0.18), left: shade(base, 0.02), right: shade(base, -0.28) };
}

/** Materiales por facción: el jugador usa concreto y verde oliva; los invasores, metal oscuro y morado. */
const FACTIONS = {
  ally: { wall: PAL.concrete, trim: PAL.olive, roof: PAL.olive, accent: PAL.blue, light: '#ffe58a', glass: PAL.glass },
  enemy: { wall: PAL.metalDark, trim: PAL.black, roof: PAL.enemy, accent: PAL.red, light: '#ff5a7a', glass: '#c46bd6' },
};

return { PAL, OUTLINE_W, faceColors, FACTIONS };
})();

// ===== render/textures.js =====
__mods["render/textures.js"] = (function () {
// render/textures.js — Ruido procedural (value noise + fbm), caché de sprites y texturas de material.
const { PAL, OUTLINE_W } = __mods["render/palette.js"];
const { mulberry32 } = __mods["utils.js"];

/** Resolución interna de los sprites (más alta = más nítido con zoom, más memoria). */
const SPRITE_RES = 1.5;

/** Canvas fuera de pantalla (OffscreenCanvas si existe; si no, un <canvas>). */
function makeCanvas(w, h) {
  w = Math.max(1, Math.ceil(w));
  h = Math.max(1, Math.ceil(h));
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** <canvas> del DOM (necesario para toDataURL en los iconos). */
function makeDomCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

// ---------- Ruido ----------

/** Hash entero de una celda -> [0,1). */
function hashCell(x, y, seed) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Value noise 2D suavizado. Devuelve una función (x, y) -> [0,1]. */
function valueNoise(seed) {
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = sm(x - xi), v = sm(y - yi);
    const a = hashCell(xi, yi, seed), b = hashCell(xi + 1, yi, seed);
    const c = hashCell(xi, yi + 1, seed), d = hashCell(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/** Ruido fractal (varias octavas). */
function fbm(noise, x, y, octaves = 3) {
  let v = 0, amp = 0.5, f = 1, total = 0;
  for (let i = 0; i < octaves; i++) {
    v += noise(x * f, y * f) * amp;
    total += amp;
    amp *= 0.5;
    f *= 2;
  }
  return v / total;
}

// ---------- Caché de sprites ----------
const spriteCache = new Map();

/**
 * Devuelve un sprite cacheado. draw(g) dibuja con el origen en el punto de anclaje (ax, ay)
 * y puede devolver metadatos (luces, chimeneas...). Se dibuja UNA vez y se reutiliza.
 */
function cachedSprite(key, w, h, ax, ay, draw) {
  let s = spriteCache.get(key);
  if (s) return s;
  const c = makeCanvas(w * SPRITE_RES, h * SPRITE_RES);
  const g = c.getContext('2d');
  g.scale(SPRITE_RES, SPRITE_RES);
  g.translate(ax, ay);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const meta = draw(g) || {};
  s = { img: c, w, h, ax, ay, meta };
  spriteCache.set(key, s);
  return s;
}

/** Dibuja un sprite con su anclaje en (wx, wy). */
function drawSprite(ctx, s, wx, wy, alpha = 1) {
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(s.img, wx - s.ax, wy - s.ay, s.w, s.h);
  if (alpha !== 1) ctx.globalAlpha = 1;
}

const spriteCount = () => spriteCache.size;

// ---------- Primitivas de dibujo con estilo ----------

/** Traza un polígono. */
function pathPoly(g, pts) {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  g.closePath();
}

/** Rellena un polígono con contorno grueso. */
function fillPoly(g, pts, fill, outline = true) {
  pathPoly(g, pts);
  g.fillStyle = fill;
  g.fill();
  if (outline) { g.strokeStyle = PAL.outline; g.lineWidth = OUTLINE_W; g.stroke(); }
}

/** Salpica puntos/trazos dentro de un polígono (textura de concreto, tierra, óxido...). */
function speckle(g, pts, color, count, seed, size = 1.5) {
  const rng = mulberry32(seed);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  g.save();
  pathPoly(g, pts);
  g.clip();
  g.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = minX + rng() * (maxX - minX), y = minY + rng() * (maxY - minY);
    g.fillRect(x, y, size * (0.5 + rng()), size * (0.5 + rng() * 0.6));
  }
  g.restore();
}

/** Remaches a lo largo de un segmento. */
function rivets(g, a, b, n, color = '#d9dfe3') {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.arc(x + 0.6, y + 0.6, 1.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = color;
    g.beginPath(); g.arc(x, y, 1.1, 0, Math.PI * 2); g.fill();
  }
}

/** Sombra proyectada suave (elipse) en el suelo. */
function softShadow(g, x, y, rx, ry, alpha = 0.28) {
  g.save();
  g.fillStyle = `rgba(20,30,10,${alpha})`;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** Contorno grueso sobre la ruta actual. */
function strokeOutline(g, w = OUTLINE_W) {
  g.strokeStyle = PAL.outline;
  g.lineWidth = w;
  g.stroke();
}

return { SPRITE_RES, makeCanvas, makeDomCanvas, valueNoise, fbm, cachedSprite, drawSprite, spriteCount, pathPoly, fillPoly, speckle, rivets, softShadow, strokeOutline };
})();

// ===== render/shapes.js =====
__mods["render/shapes.js"] = (function () {
// render/shapes.js — Primitivas isométricas con estilo (volumen, contorno y textura) para construir edificios.
// Coordenadas locales: (x, y) en casillas desde la esquina superior de la huella y z en píxeles hacia arriba.
const { PAL, OUTLINE_W, faceColors } = __mods["render/palette.js"];
const { fillPoly, pathPoly, speckle, rivets, strokeOutline } = __mods["render/textures.js"];
const { shade, mulberry32 } = __mods["utils.js"];

/** Proyección local: casilla (x, y) a altura z -> píxel relativo al anclaje. */
const isoP = (x, y, z = 0) => ({ x: (x - y) * 32, y: (x + y) * 16 - z });

/**
 * Caja isométrica. tex: 'concrete' | 'metal' | 'camo' | 'wood' | 'plain'.
 * Devuelve las caras para poder añadir detalles (ventanas, rayas…).
 */
function box(g, x0, y0, x1, y1, z0, z1, base, tex = 'plain', seed = 1) {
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
function cylinder(g, cx, cy, r, z0, z1, base, bands = 0) {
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
function tentPrism(g, x0, y0, x1, y1, z0, zr, base, tex = 'camo', seed = 3) {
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
function quonset(g, x0, y0, x1, y1, z0, base, seg = 8) {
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
function windowLeft(g, xa, xb, yy, za, zb, glass = PAL.glass) {
  const pts = [isoP(xa, yy, za), isoP(xb, yy, za), isoP(xb, yy, zb), isoP(xa, yy, zb)];
  fillPoly(g, pts, PAL.black);
  const inner = [isoP(xa + 0.04, yy, za + 2), isoP(xb - 0.04, yy, za + 2), isoP(xb - 0.04, yy, zb - 2), isoP(xa + 0.04, yy, zb - 2)];
  fillPoly(g, inner, glass, false);
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(inner[0].x + 2, inner[0].y - 3); g.lineTo(inner[3].x + 4, inner[3].y + 2); g.stroke();
  return isoP((xa + xb) / 2, yy, (za + zb) / 2);
}

/** Ventana blindada sobre la cara derecha (plano x = xx). */
function windowRight(g, xx, ya, yb, za, zb, glass = PAL.glass) {
  const pts = [isoP(xx, yb, za), isoP(xx, ya, za), isoP(xx, ya, zb), isoP(xx, yb, zb)];
  fillPoly(g, pts, PAL.black);
  const inner = [isoP(xx, yb - 0.04, za + 2), isoP(xx, ya + 0.04, za + 2), isoP(xx, ya + 0.04, zb - 2), isoP(xx, yb - 0.04, zb - 2)];
  fillPoly(g, inner, shade(glass, -0.25), false);
  return isoP(xx, (ya + yb) / 2, (za + zb) / 2);
}

/** Fila de sacos de arena entre dos puntos del suelo (en casillas). */
function sandbagLine(g, ax, ay, bx, by, rows = 2) {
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
function antennaMast(g, x, y, z, h) {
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
function flagOn(g, x, y, z, h, color = PAL.olive) {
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
function starShape(g, cx, cy, r, color) {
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
function solarPanel(g, x0, y0, x1, y1, z) {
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
function crate(g, x, y, z, s, color = '#a87b45') {
  const f = box(g, x, y, x + s, y + s, z, z + s * 30, color, 'wood');
  g.strokeStyle = PAL.outline; g.lineWidth = 1.5;
  const m = isoP(x + s / 2, y + s, z), m2 = isoP(x + s / 2, y + s, z + s * 30);
  g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m2.x, m2.y); g.stroke();
  return f;
}

/** Franjas de peligro amarillas y negras sobre una cara (4 puntos). */
function hazardStripes(g, face) {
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
function pipe(g, a, b, color = PAL.metal) {
  g.lineCap = 'round';
  g.strokeStyle = PAL.outline; g.lineWidth = 7;
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  g.strokeStyle = color; g.lineWidth = 4; g.stroke();
}

/** Crecimientos alienígenas (cristales morados) para las estructuras invasoras. */
function alienGrowth(g, x, y, z, seed) {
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

return { isoP, box, cylinder, tentPrism, quonset, windowLeft, windowRight, sandbagLine, antennaMast, flagOn, starShape, solarPanel, crate, hazardStripes, pipe, alienGrowth };
})();

// ===== render/buildingsArt.js =====
__mods["render/buildingsArt.js"] = (function () {
// render/buildingsArt.js — Arte de cada edificio por tipo, nivel (1 prefabricado … 5 fortaleza tecnológica) y facción.
// Cada combinación se dibuja una vez en caché. Las partes animadas (cañones, radar) se dibujan por frame.
const { BUILDINGS } = __mods["data.js"];
const { PAL, FACTIONS, OUTLINE_W } = __mods["render/palette.js"];
const { cachedSprite, fillPoly, softShadow, strokeOutline } = __mods["render/textures.js"];
const { isoP, box, cylinder, tentPrism, quonset, windowLeft, windowRight, sandbagLine, antennaMast, flagOn, starShape, solarPanel, crate, hazardStripes, pipe, alienGrowth } = __mods["render/shapes.js"];
const { shade, mulberry32 } = __mods["utils.js"];

const PAD = 14;

/** Sprite cacheado de un edificio. stage: 'normal' | 'build'. Devuelve { img, w, h, ax, ay, meta }. */
function getBuildingSprite(type, level, faction = 'ally', stage = 'normal', variant = 0) {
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
function getRubbleSprite(size) {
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
function drawTurretGun(ctx, x, y, angle, kind, recoil = 0, faction = 'ally') {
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
function drawRadarDish(ctx, x, y, t) {
  const c = Math.cos(t), w = 4 + Math.abs(c) * 16;
  ctx.beginPath(); ctx.ellipse(x, y, w, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = c > 0 ? '#eef1f3' : '#b8c0c6'; ctx.fill();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = OUTLINE_W; ctx.stroke();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + c * 10, y - 4); ctx.stroke();
  ctx.fillStyle = PAL.red; ctx.beginPath(); ctx.arc(x + c * 10, y - 4, 2, 0, Math.PI * 2); ctx.fill();
}

/** Grietas sobre un edificio dañado (más grietas cuanto menos vida). */
function drawCracks(ctx, x, y, s, hpFrac, seed) {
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

return { getBuildingSprite, getRubbleSprite, drawTurretGun, drawRadarDish, drawCracks };
})();

// ===== render/unitsArt.js =====
__mods["render/unitsArt.js"] = (function () {
// render/unitsArt.js — Tropas e invasores dibujados por piezas (piernas, torso, brazos, armas) y animados:
// idle (respira), walk (balanceo y pasos), attack (anticipación, disparo, retroceso), hurt (parpadeo blanco),
// spawn (rebote al aterrizar) y die (los orgánicos se desintegran; robots y ciborgs explotan desde combat.js).
const { PAL, OUTLINE_W } = __mods["render/palette.js"];
const { gridToWorld } = __mods["render/isometric.js"];
const { shade } = __mods["utils.js"];

/** Escala visual de cada tipo. */
const SIZES = { soldier: 1, sniper: 1, tank: 1.25, drone: 1, brutus: 1.55, chispa: 0.75, lanzarrocas: 1.15, zangano: 0.95, elite: 1.1, titan: 2.9 };
/** Altura de vuelo (px) de las unidades aéreas. */
const AIR_Z = { drone: 26, zangano: 30 };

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
function drawUnitRig(ctx, u) {
  (RIGS[u.type] || RIGS.soldier)(ctx, u);
}

/** Dibuja una unidad en el mundo: sombra, cuerpo animado y barra de vida (solo si está herida). */
function drawUnit(ctx, u) {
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
const muzzleHeight = (type) => (AIR_Z[type] || 0) + 20 * (SIZES[type] || 1);

return { AIR_Z, drawUnitRig, drawUnit, muzzleHeight };
})();

// ===== render/icons.js =====
__mods["render/icons.js"] = (function () {
// render/icons.js — Iconos de interfaz dibujados por código (sin emojis) y retratos de edificios, tropas y personajes.
// Se generan una vez como imágenes (dataURL) para usarlas en el HUD y los menús.
const { PAL, OUTLINE_W } = __mods["render/palette.js"];
const { makeDomCanvas } = __mods["render/textures.js"];
const { getBuildingSprite } = __mods["render/buildingsArt.js"];
const { drawUnitRig } = __mods["render/unitsArt.js"];
const { BUILDINGS } = __mods["data.js"];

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
function iconURL(name) {
  if (cache.has(name)) return cache.get(name);
  const c = makeDomCanvas(64, 64), g = c.getContext('2d');
  (DRAW[name] || DRAW.info)(g);
  const url = c.toDataURL();
  cache.set(name, url);
  return url;
}

/** <img> HTML de un icono. */
const ic = (name, size = 18, cls = '') => `<img class="ic ${cls}" src="${iconURL(name)}" width="${size}" height="${size}" alt="">`;

/** Canvas de un icono (para dibujarlo en el mundo, p. ej. burbujas de recoger). */
const canvasCache = new Map();
function iconCanvas(name) {
  if (!canvasCache.has(name)) {
    const c = makeDomCanvas(64, 64);
    (DRAW[name] || DRAW.info)(c.getContext('2d'));
    canvasCache.set(name, c);
  }
  return canvasCache.get(name);
}

/** Retrato de un edificio (su sprite real reducido). */
function buildingPortrait(type, level = 1, faction = 'ally') {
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
function unitPortrait(type) {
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
function characterPortrait(who) {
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
const RES_ICON = { money: 'money', rations: 'rations', metal: 'metal', credits: 'credits' };

/** HTML de un coste con iconos. */
function costIcons(cost, have) {
  return Object.entries(cost).map(([r, v]) => `<span class="cost ${have && (have[r] || 0) < v ? 'lack' : ''}">${ic(RES_ICON[r], 15)}${v.toLocaleString('es-ES')}</span>`).join(' ');
}

void BUILDINGS; void OUTLINE_W;

return { iconURL, ic, iconCanvas, buildingPortrait, unitPortrait, characterPortrait, RES_ICON, costIcons };
})();

// ===== fx/particles.js =====
__mods["fx/particles.js"] = (function () {
// fx/particles.js — Partículas (humo, chispas, polvo, piezas, casquillos, destellos, números de daño) y
// marcas en el suelo (cráteres, quemaduras). Posiciones en casillas (x, y) + altura z en píxeles.
const { gridToWorld } = __mods["render/isometric.js"];
const { PAL } = __mods["render/palette.js"];

const MAX_PARTICLES = 700;
const parts = [];
const decals = [];

/** Recetas de cada tipo de partícula. */
const KINDS = {
  smoke: { life: 1.8, size: [5, 10], grow: 9, gravity: -14, drag: 0.6, colors: ['rgba(90,90,95,0.45)', 'rgba(140,140,145,0.4)'] },
  blacksmoke: { life: 2.2, size: [7, 12], grow: 12, gravity: -18, drag: 0.5, colors: ['rgba(30,30,32,0.55)', 'rgba(55,50,50,0.5)'] },
  steam: { life: 1.4, size: [4, 8], grow: 10, gravity: -16, drag: 0.6, colors: ['rgba(240,245,250,0.55)'] },
  dust: { life: 0.9, size: [4, 8], grow: 10, gravity: -2, drag: 2.2, colors: ['rgba(190,160,110,0.55)', 'rgba(160,135,95,0.5)'] },
  spark: { life: 0.45, size: [1.5, 2.5], grow: -2, gravity: 160, drag: 0.4, colors: ['#fff3a0', '#ffb02e'], glow: true },
  fire: { life: 0.6, size: [4, 7], grow: -5, gravity: -30, drag: 0.8, colors: ['rgba(255,170,40,0.8)', 'rgba(255,90,30,0.7)'], glow: true },
  flash: { life: 0.18, size: [16, 24], grow: 40, gravity: 0, drag: 0, colors: ['rgba(255,240,170,0.9)'], glow: true },
  debris: { life: 1.1, size: [2.5, 4.5], grow: 0, gravity: 220, drag: 0.2, colors: [PAL.metalDark, PAL.concrete, PAL.rock], solid: true },
  shell: { life: 0.6, size: [1.2, 1.8], grow: 0, gravity: 260, drag: 0.1, colors: ['#e8c35a'], solid: true },
  goo: { life: 0.8, size: [2.5, 4], grow: -2, gravity: 140, drag: 0.3, colors: ['#9fd34a', '#6fae2e'], solid: true },
  coin: { life: 0.8, size: [2.5, 3.5], grow: 0, gravity: 150, drag: 0.2, colors: ['#ffe36a'], glow: true },
  text: { life: 0.9, size: [1, 1], grow: 0, gravity: -40, drag: 1.5, colors: ['#ffffff'] },
};

/** Crea una partícula. opts: { z, vx, vy, vz, text, color, size, life } */
function spawnParticle(kind, x, y, opts = {}) {
  const k = KINDS[kind];
  if (!k || parts.length >= MAX_PARTICLES) return;
  const r = Math.random;
  parts.push({
    kind, x, y, z: opts.z ?? 0,
    vx: opts.vx ?? 0, vy: opts.vy ?? 0, vz: opts.vz ?? 0,
    life: opts.life ?? k.life * (0.8 + r() * 0.4), t: 0,
    size: opts.size ?? k.size[0] + r() * (k.size[1] - k.size[0]),
    color: opts.color ?? k.colors[Math.floor(r() * k.colors.length)],
    text: opts.text, rot: r() * 6,
  });
}

/** Ráfaga de n partículas con velocidad aleatoria. spread en casillas/s, up = velocidad vertical en px/s. */
function burstParticles(kind, x, y, n, opts = {}) {
  const spread = opts.spread ?? 1.5, up = opts.up ?? 60;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = Math.random() * spread;
    spawnParticle(kind, x, y, { z: opts.z ?? 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: up * (0.4 + Math.random()), color: opts.color });
  }
}

/** Número de daño flotante. */
function damageNumber(x, y, z, amount, color = '#ffffff') {
  spawnParticle('text', x, y, { z, vz: 30, text: String(Math.round(amount)), color });
}

/** Marca en el suelo: 'crater' | 'scorch'. */
function addDecal(kind, x, y, size = 1) {
  decals.push({ kind, x, y, size, t: 0, life: kind === 'crater' ? 40 : 20 });
  if (decals.length > 80) decals.shift();
}

function updateParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i], k = KINDS[p.kind];
    p.t += dt;
    if (p.t >= p.life) { parts.splice(i, 1); continue; }
    p.vz -= k.gravity * dt;
    p.z += p.vz * dt;
    const d = Math.max(0, 1 - k.drag * dt);
    p.vx *= d; p.vy *= d;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (k.solid && p.z < 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; }
    p.size = Math.max(0.5, p.size + k.grow * dt);
    p.rot += dt * 6;
  }
  for (let i = decals.length - 1; i >= 0; i--) { decals[i].t += dt; if (decals[i].t > decals[i].life) decals.splice(i, 1); }
}

/** Dibuja las marcas del suelo (antes que edificios y unidades). */
function drawDecals(ctx) {
  for (const d of decals) {
    const p = gridToWorld(d.x, d.y);
    const a = Math.min(1, (d.life - d.t) / 3);
    ctx.globalAlpha = a;
    if (d.kind === 'crater') {
      ctx.fillStyle = 'rgba(70,55,40,0.75)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 16 * d.size, 8 * d.size, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(30,25,20,0.7)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 10 * d.size, 5 * d.size, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(150,120,80,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 1, 16 * d.size, 8 * d.size, 0, Math.PI, 0); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(25,20,15,0.45)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 12 * d.size, 6 * d.size, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** Dibuja las partículas (encima de todo lo demás). */
function drawParticles(ctx) {
  for (const p of parts) {
    const k = KINDS[p.kind], w = gridToWorld(p.x, p.y);
    const a = 1 - p.t / p.life;
    if (p.kind === 'text') {
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.font = 'bold 13px "Arial Black", Impact, sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = PAL.outline;
      ctx.strokeText(p.text, w.x, w.y - p.z);
      ctx.fillStyle = p.color; ctx.fillText(p.text, w.x, w.y - p.z);
      continue;
    }
    ctx.globalAlpha = k.solid ? Math.min(1, a * 2) : a;
    if (k.glow) ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = p.color;
    if (k.solid) {
      ctx.save(); ctx.translate(w.x, w.y - p.z); ctx.rotate(p.rot);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(w.x, w.y - p.z, p.size, 0, Math.PI * 2); ctx.fill();
    }
    if (k.glow) ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}

/** Borra todo (al entrar o salir de un ataque). */
function clearParticles() {
  parts.length = 0;
  decals.length = 0;
}

const particleCount = () => parts.length;

return { spawnParticle, burstParticles, damageNumber, addDecal, updateParticles, drawDecals, drawParticles, clearParticles, particleCount };
})();

// ===== world/paths.js =====
__mods["world/paths.js"] = (function () {
// world/paths.js — A* sobre la cuadrícula (tropas y caminos) y caminos automáticos hasta el Cuartel General.
const { CONFIG, BUILDINGS } = __mods["data.js"];
const { PAL } = __mods["render/palette.js"];
const { gridToWorld, TILE_W, TILE_H } = __mods["render/isometric.js"];
const { makeCanvas } = __mods["render/textures.js"];

const N = CONFIG.gridSize;
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

/**
 * A* en una cuadrícula N×N.
 * cost(x, y) -> número (coste de entrar) o Infinity si está bloqueada.
 * isGoal(x, y) -> true al llegar. (tx, ty) guía la heurística. Devuelve [{x,y}...] o null.
 */
function astar(sx, sy, cost, isGoal, tx, ty, maxNodes = 2500, diagonal = true) {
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
function occupancy(buildings) {
  const occ = new Int32Array(N * N);
  for (const b of buildings) {
    if (b.alive === false) continue;
    const s = BUILDINGS[b.type].size;
    for (let x = b.x; x < b.x + s; x++) for (let y = b.y; y < b.y + s; y++) if (x < N && y < N) occ[y * N + x] = b.id;
  }
  return occ;
}

/** Calcula los caminos de cada edificio hasta el Cuartel General. Devuelve Uint8Array (1 = camino). */
function computeRoads(buildings) {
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
function renderRoads(roads, asphalt) {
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

return { astar, occupancy, computeRoads, renderRoads };
})();

// ===== world/ambient.js =====
__mods["world/ambient.js"] = (function () {
// world/ambient.js — Vida de la base: soldados que patrullan y hacen guardia, helicópteros que pasan,
// nubes con sombra y ciclo de día/noche.
const { CONFIG } = __mods["data.js"];
const { PAL, OUTLINE_W } = __mods["render/palette.js"];
const { gridToWorld } = __mods["render/isometric.js"];
const { astar, occupancy } = __mods["world/paths.js"];
const { clamp } = __mods["utils.js"];

const N = CONFIG.gridSize;
const ambient = { soldiers: [], heli: null, heliTimer: 12, clouds: [], occ: null };

/** Prepara patrullas y nubes. */
function initAmbient(count = 5) {
  ambient.soldiers = [];
  for (let i = 0; i < count; i++) {
    ambient.soldiers.push({ id: 900 + i, type: 'soldier', team: 'amb', x: 12 + Math.random() * 6, y: 12 + Math.random() * 6, hp: 1, maxHp: 1, path: [], wait: Math.random() * 3, facing: 1, walkPhase: 0, moving: false, alive: true });
  }
  ambient.clouds = Array.from({ length: 4 }, (_, i) => ({ x: -10 + i * 12, y: Math.random() * N, r: 2.5 + Math.random() * 2.5, speed: 0.25 + Math.random() * 0.2 }));
}

/** Recalcula los obstáculos (al cambiar los edificios). */
function refreshAmbient(buildings) {
  ambient.occ = occupancy(buildings);
}

function newPatrolTarget(s, roads, unlocked) {
  const candidates = [];
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(Math.random() * N), y = Math.floor(Math.random() * N);
    if (ambient.occ && ambient.occ[y * N + x]) continue;
    if (!unlocked(x, y)) continue;
    if (roads && roads[y * N + x]) return { x, y };
    candidates.push({ x, y });
  }
  return candidates[0] || null;
}

/** Avanza patrullas, helicóptero y nubes. */
function updateAmbient(dt, roads, unlocked) {
  for (const s of ambient.soldiers) {
    if (s.wait > 0) { s.wait -= dt; s.moving = false; continue; }
    if (!s.path.length) {
      const t = newPatrolTarget(s, roads, unlocked);
      const occ = ambient.occ;
      const path = t && occ ? astar(s.x, s.y, (x, y) => (occ[y * N + x] ? Infinity : 1), (x, y) => x === t.x && y === t.y, t.x, t.y, 900) : null;
      s.path = path ? path.slice(1) : [];
      if (!s.path.length) { s.wait = 1 + Math.random() * 2; continue; }
    }
    const p = s.path[0], tx = p.x + 0.5, ty = p.y + 0.5;
    const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { s.path.shift(); if (!s.path.length) s.wait = 2 + Math.random() * 4; continue; }
    const step = Math.min(d, 0.9 * dt);
    s.x += (dx / d) * step; s.y += (dy / d) * step;
    s.moving = true; s.walkPhase += dt * 9;
    if (Math.abs(dx - dy) > 0.01) s.facing = dx - dy > 0 ? 1 : -1;
  }
  ambient.heliTimer -= dt;
  if (!ambient.heli && ambient.heliTimer <= 0) {
    const fromLeft = Math.random() < 0.5;
    ambient.heli = { x: fromLeft ? -14 : N + 14, y: 4 + Math.random() * (N - 8), vx: fromLeft ? 3.2 : -3.2, vy: (Math.random() - 0.5) * 0.8 };
    ambient.heliTimer = 35 + Math.random() * 30;
  }
  const h = ambient.heli;
  if (h) { h.x += h.vx * dt; h.y += h.vy * dt; if (h.x < -16 || h.x > N + 16) ambient.heli = null; }
  for (const c of ambient.clouds) { c.x += c.speed * dt; c.y -= c.speed * 0.3 * dt; if (c.x > N + 14) { c.x = -14; c.y = Math.random() * N + 6; } }
}

/** Factor de noche (0 = día, 1 = noche cerrada) según la hora real. */
function nightFactor() {
  if (new URLSearchParams(location.search).has('dia')) return 0;   // ?dia fuerza el día (útil para capturas)
  if (new URLSearchParams(location.search).has('noche')) return 1; // ?noche fuerza la noche
  const t = ((Date.now() / 60000) % CONFIG.dayLengthMin) / CONFIG.dayLengthMin;
  const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  return ss(0.5, 0.62, t) - ss(0.9, 1.0, t);
}

/** Helicóptero que cruza (con sombra en el suelo). */
function drawHelicopter(ctx, h, z = 110) {
  const p = gridToWorld(h.x, h.y), dir = h.vx > 0 ? 1 : -1;
  ctx.fillStyle = 'rgba(20,30,10,0.22)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(p.x, p.y - z); ctx.scale(dir, 1);
  ctx.lineCap = 'round';
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(-34, -6); ctx.stroke();
  ctx.strokeStyle = PAL.olive; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(4, 0, 18, 10, 0, 0, Math.PI * 2); ctx.fillStyle = PAL.olive; ctx.fill();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = OUTLINE_W; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(12, -2, 7, 5, 0, 0, Math.PI * 2); ctx.fillStyle = PAL.glass; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(16, 12); ctx.moveTo(-2, 10); ctx.lineTo(-2, 12); ctx.moveTo(12, 10); ctx.lineTo(12, 12); ctx.stroke();
  const k = Math.cos(performance.now() / 25) * 30;
  ctx.fillStyle = 'rgba(220,230,235,0.4)'; ctx.beginPath(); ctx.ellipse(4, -12, 32, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.outline; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4 - k, -12); ctx.lineTo(4 + k, -12); ctx.stroke();
  ctx.beginPath(); ctx.arc(-34, -6, 6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(220,230,235,0.4)'; ctx.fill();
  ctx.restore();
}

/** Sombras de nubes sobre el suelo. */
function drawCloudShadows(ctx) {
  ctx.fillStyle = 'rgba(20,40,60,0.10)';
  for (const c of ambient.clouds) {
    const p = gridToWorld(c.x, c.y);
    for (const [dx, dy, k] of [[0, 0, 1], [c.r * 18, 6, 0.7], [-c.r * 16, 4, 0.6]]) {
      ctx.beginPath(); ctx.ellipse(p.x + dx, p.y + dy, c.r * 34 * k, c.r * 14 * k, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

return { ambient, initAmbient, refreshAmbient, updateAmbient, nightFactor, drawHelicopter, drawCloudShadows };
})();

// ===== buildings.js =====
__mods["buildings.js"] = (function () {
// buildings.js — Construcción, mejoras, venta, producción, recolección y entrenamiento de tropas.
const { CONFIG, BUILDINGS, TROOPS, scaledCost, productionPerHour, buildTimeMs, creditsForMs, maxCountFor } = __mods["data.js"];
const { state, session, pay, canAfford, addRes, addXp, incStat, hqLevel, countType, completedOf, bestLevelOf, armyHousing, armyCapacity, productionBonus } = __mods["state.js"];
const { canPlace } = __mods["map.js"];
const { emit } = __mods["utils.js"];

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
  if (countType(type) >= maxCountFor(type, hqLevel())) return maxCountFor(type, hqLevel()) === 0 ? 'Requiere un Cuartel General de más nivel' : 'Máximo alcanzado: mejora el Cuartel General';
  if (!d.noBuilder && buildersBusy() >= CONFIG.builders) return 'Todos los ingenieros están ocupados';
  if (!canAfford(scaledCost(type, 1))) return 'Recursos insuficientes';
  return null;
}

/** Coloca un edificio nuevo en (x, y). Devuelve error o null. */
function placeNew(type, x, y) {
  const err = checkBuild(type);
  if (err) return err;
  if (!canPlace(state.buildings, type, x, y, null, true)) return 'No hay espacio ahí (o la parcela está bloqueada)';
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
  if (b.type === 'hq') {
    const need = d.reqPlayerLevelByHQ[b.level];
    if (state.player.level < need) return `Requiere nivel de jugador ${need}`;
  } else if (b.level >= hqLevel()) {
    return 'Mejora antes el Cuartel General';
  }
  if (!d.noBuilder && buildersBusy() >= CONFIG.builders) return 'Todos los ingenieros están ocupados';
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
const speedUpCost = (b) => (b.build ? creditsForMs(b.build.end - Date.now()) : 0);

/** Termina la obra pagando gemas. */
function speedUp(b) {
  const cost = speedUpCost(b);
  if (!b.build) return 'No hay obra que acelerar';
  if (state.res.credits < cost) return 'Créditos insuficientes';
  state.res.credits -= cost;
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
  if (b.type === 'hq') return 'No puedes vender el Cuartel General';
  for (const [r, v] of Object.entries(sellValue(b))) addRes(r, v);
  state.buildings = state.buildings.filter((x) => x.id !== b.id);
  if (session.selectedId === b.id) session.selectedId = null;
  emit('buildings');
  return null;
}

/** Mueve un edificio a (x, y). */
function moveBuilding(b, x, y) {
  if (!canPlace(state.buildings, b.type, x, y, b.id, true)) return 'No hay espacio ahí (o la parcela está bloqueada)';
  b.x = x;
  b.y = y;
  emit('buildings');
  return null;
}

// ================= PRODUCCIÓN =================

/** Máximo que puede acumular un productor. */
/** Producción por hora real de un edificio (con el bono de los generadores). */
const effectiveRate = (b) => productionPerHour(b.type, b.level) * (1 + productionBonus());

const bufferMax = (b) => effectiveRate(b) * CONFIG.bufferHours;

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
    emit('toast', '¡Silos llenos! Construye o mejora un Silo blindado.');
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
      const rate = effectiveRate(b);
      b.stored = Math.min(bufferMax(b), b.stored + (rate * dtMs) / 3600000);
    }
  }
  tickTraining(dtMs);
}

// ================= ENTRENAMIENTO =================

/** Velocidad de entrenamiento: cada cuartel terminado entrena en paralelo. */
const trainingSpeed = () => completedOf('training').length;

/** Error que impide entrenar "type", o null. */
function checkTrain(type) {
  const t = TROOPS[type];
  if (!trainingSpeed()) return 'Necesitas un Campo de entrenamiento terminado';
  for (const [bt, lvl] of Object.entries(t.req)) if (bestLevelOf(bt) < lvl) return `Requiere ${BUILDINGS[bt].name} nivel ${lvl}`;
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
  const cost = creditsForMs(queueTimeLeft());
  if (!state.trainQueue.length) return 'La cola está vacía';
  if (state.res.credits < cost) return 'Créditos insuficientes';
  state.res.credits -= cost;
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

return { buildersBusy, getBuilding, checkBuild, placeNew, checkUpgrade, startUpgrade, completeBuild, speedUpCost, speedUp, sellValue, sellBuilding, moveBuilding, effectiveRate, bufferMax, readyToCollect, collect, tickEconomy, trainingSpeed, checkTrain, trainTroop, queueTimeLeft, speedUpTraining, cancelTraining };
})();

// ===== render/scene.js =====
__mods["render/scene.js"] = (function () {
// render/scene.js — Composición del frame: terreno, caminos, parcelas, grilla (solo al construir), edificios
// con partes animadas, unidades, proyectiles, partículas, cielo y noche con luces de la base.
const { CONFIG, BUILDINGS, RESOURCES } = __mods["data.js"];
const { PAL } = __mods["render/palette.js"];
const { view, camera, gridToWorld, screenToWorld, TILE_W, TILE_H, shakeOffset } = __mods["render/isometric.js"];
const { getBuildingSprite, getRubbleSprite, drawTurretGun, drawRadarDish, drawCracks } = __mods["render/buildingsArt.js"];
const { drawSprite, cachedSprite } = __mods["render/textures.js"];
const { drawUnit } = __mods["render/unitsArt.js"];
const { iconCanvas, RES_ICON } = __mods["render/icons.js"];
const { drawParticles, drawDecals, spawnParticle } = __mods["fx/particles.js"];
const { ambient, drawHelicopter, drawCloudShadows, nightFactor } = __mods["world/ambient.js"];
const { readyToCollect } = __mods["buildings.js"];
const { parcelOrigin, parcelUnlockable, nextParcelCost, sizeOf } = __mods["map.js"];
const { state } = __mods["state.js"];
const { turretStats } = __mods["data.js"];
const { mulberry32 } = __mods["utils.js"];

const N = CONFIG.gridSize;
/** Último sprite dibujado de cada edificio (WeakMap: no se guarda en la partida). */
const sprOf = new WeakMap();

/**
 * Dibuja la escena. opts: { terrain, roads, buildings, units, faction, ghost, selectedId, battle,
 * noDeploy, projectiles, beams, extraSky(ctx), dt }
 */
function drawScene(ctx, opts) {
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
function pickBuilding(list, sx, sy) {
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

return { drawScene, pickBuilding };
})();

// ===== input.js =====
__mods["input.js"] = (function () {
// input.js — Entrada unificada ratón/táctil: tocar, arrastrar, desplazar la cámara y zoom (rueda o pellizco).
const { camera, screenToWorld, clampCamera } = __mods["render/isometric.js"];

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
  canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); press = null; pinch = null; camera.dragging = false; });
  canvas.addEventListener('wheel', onWheel, { passive: false });
}

function onDown(e, canvas, handlers) {
  handlers.onFirstInput?.();
  canvas.setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    press = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false, custom: false };
    camera.dragging = true;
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
  if (pointers.size === 0) camera.dragging = false;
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

return { initInput };
})();

// ===== audio.js =====
__mods["audio.js"] = (function () {
// audio.js — Efectos de sonido sintetizados con Web Audio API (sin archivos externos): disparos, explosiones,
// motores, sirenas, rugidos de monstruos y aterrizaje de cápsulas.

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

/** Ruido con filtro paso alto (disparos secos). */
function crack(dur, vol, freq = 1800, delay = 0) {
  const t = actx.currentTime + delay;
  const len = Math.floor(actx.sampleRate * dur);
  const buf = actx.createBuffer(1, len, actx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = actx.createBufferSource(); src.buffer = buf;
  const f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = freq;
  const g = actx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(actx.destination);
  src.start(t);
}

const SFX = {
  click: () => tone(660, 0.05, 'square', 0.04),
  coin: () => { tone(988, 0.08, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, null, 0.07); },
  build: () => { noise(0.08, 0.25, 900); crack(0.05, 0.2, 2500, 0.12); noise(0.08, 0.2, 900, 0.24); },
  complete: () => arp([523, 659, 784, 1047], 0.08),
  levelup: () => arp([523, 659, 784, 1047, 1319, 1568], 0.09, 'square', 0.07),
  error: () => tone(170, 0.2, 'sawtooth', 0.06, 110),
  train: () => { tone(440, 0.08, 'triangle', 0.07, 660); crack(0.04, 0.12, 3000, 0.05); },
  deploy: () => { noise(0.12, 0.12, 700); tone(300, 0.08, 'square', 0.03, 200); },
  hit: () => { noise(0.07, 0.2, 1500); tone(120, 0.08, 'sine', 0.08, 70); },
  shot: () => { crack(0.07, 0.22, 1500); tone(180, 0.05, 'square', 0.03, 90); },
  sniper: () => { crack(0.12, 0.3, 900); tone(90, 0.25, 'sine', 0.08, 50); },
  mg: () => { for (let i = 0; i < 3; i++) crack(0.04, 0.16, 1800, i * 0.07); },
  cannon: () => { noise(0.35, 0.35, 380); tone(70, 0.3, 'sine', 0.18, 35); },
  thump: () => { tone(160, 0.12, 'sine', 0.12, 80); noise(0.06, 0.1, 600); },
  laser: () => tone(1800, 0.18, 'sawtooth', 0.04, 300),
  rocket: () => { noise(0.5, 0.12, 2200); tone(300, 0.5, 'sawtooth', 0.02, 900); },
  boom: () => { noise(0.5, 0.38, 450); tone(95, 0.4, 'sine', 0.18, 35); },
  collapse: () => { noise(0.9, 0.35, 300); noise(0.4, 0.2, 1200, 0.15); tone(60, 0.6, 'sine', 0.15, 30); },
  siren: () => { tone(520, 0.45, 'sawtooth', 0.04, 880); tone(880, 0.45, 'sawtooth', 0.04, 520, 0.45); },
  roar: () => { tone(110, 0.6, 'sawtooth', 0.09, 60); tone(75, 0.6, 'square', 0.04, 50); noise(0.5, 0.08, 400); },
  podLand: () => { noise(0.3, 0.25, 2500); tone(140, 0.35, 'sine', 0.2, 40, 0.05); noise(0.4, 0.3, 350, 0.05); },
  engine: () => { tone(55, 0.6, 'sawtooth', 0.06, 70); tone(110, 0.6, 'square', 0.02, 130); },
  heli: () => { for (let i = 0; i < 8; i++) noise(0.05, 0.18, 300, i * 0.11); },
  radio: () => { noise(0.25, 0.08, 3500); tone(900, 0.06, 'square', 0.03, null, 0.25); },
  victory: () => arp([392, 523, 659, 784, 659, 1047], 0.12, 'square', 0.07),
  defeat: () => arp([440, 392, 330, 262], 0.18, 'triangle', 0.08),
};

/** Reproduce un efecto de sonido por nombre. */
function sfx(name) {
  if (!soundOn || !actx || !SFX[name]) return;
  const now = performance.now();
  if (now - (lastPlayed[name] || 0) < 70) return;
  lastPlayed[name] = now;
  try {
    SFX[name]();
  } catch (e) {
    /* el audio nunca debe romper el juego */
  }
}

return { setSoundEnabled, unlockAudio, sfx };
})();

// ===== combat-ai.js =====
__mods["combat-ai.js"] = (function () {
// combat-ai.js — IA de combate: objetivos por tipo, caminos A*, separación entre unidades, ataques con
// anticipación, proyectiles, torretas, daño y muertes con efectos.
const { CONFIG, BUILDINGS, TROOPS, ENEMIES, troopStats, turretStats } = __mods["data.js"];
const { astar } = __mods["world/paths.js"];
const { AIR_Z, muzzleHeight } = __mods["render/unitsArt.js"];
const { spawnParticle, burstParticles, damageNumber, addDecal } = __mods["fx/particles.js"];
const { addShake } = __mods["render/isometric.js"];
const { sfx } = __mods["audio.js"];
const { emit, dist } = __mods["utils.js"];

/** Estado de la batalla en curso (lo leen render, interfaz y combat.js). */
const battle = { active: false };

const N = CONFIG.gridSize;
const isUnit = (o) => o && o.team !== undefined;
const isDecor = (b) => !!BUILDINGS[b.type].decor;
const countable = (b) => !isDecor(b) && b.type !== 'barrier';
const WINDUP = 0.12;

function rectDist(x, y, b) {
  const s = BUILDINGS[b.type].size;
  return Math.hypot(Math.max(b.x - x, 0, x - (b.x + s)), Math.max(b.y - y, 0, y - (b.y + s)));
}

function targetPos(t) {
  if (isUnit(t)) return { x: t.x, y: t.y };
  const s = BUILDINGS[t.type].size;
  return { x: t.x + s / 2, y: t.y + s / 2 };
}

const distTo = (u, t) => (isUnit(t) ? dist(u.x, u.y, t.x, t.y) : rectDist(u.x, u.y, t));

function nearest(u, list) {
  let best = null, bd = Infinity;
  for (const t of list) { const d = distTo(u, t); if (d < bd) { bd = d; best = t; } }
  return best;
}

/** Crea una unidad. team: 'att' (jugador) | 'def' (invasores). */
function spawnUnit(type, team, x, y, lvl, dmgBonus = 0) {
  const st = troopStats(type, lvl, dmgBonus);
  const body = TROOPS[type] ? (type === 'tank' || type === 'drone' ? 'robot' : 'human') : ENEMIES[type].body;
  const u = {
    id: battle.unitId++, type, team, x, y, st, hp: st.hp, maxHp: st.hp, body, air: !!st.air, boss: !!st.boss,
    target: null, path: [], repath: 0, cd: Math.random() * 0.5, atkT: 9, pending: null,
    alive: true, deadT: 0, moving: false, walkPhase: Math.random() * 6, facing: 1, flash: 0, push: { x: 0, y: 0 }, scale: 1, jump: 0,
  };
  battle.units.push(u);
  return u;
}

// ================= OBJETIVOS =================

const canHit = (u, t) => !(isUnit(t) && t.air && u.st.range < 1.5);

/** Objetivo según el tipo de unidad. */
function findTarget(u) {
  const foes = battle.units.filter((o) => o.alive && o.team !== u.team && canHit(u, o));
  if (u.team === 'def') return enemyPriority(u, foes);
  const near = foes.filter((o) => dist(u.x, u.y, o.x, o.y) < (u.type === 'sniper' ? 6 : 3.5));
  if (near.length && u.type !== 'tank') {
    const air = near.filter((o) => o.air);
    return nearest(u, u.type === 'sniper' && air.length ? air : near);
  }
  const alive = battle.buildings.filter((b) => b.alive && countable(b));
  if (u.st.prefersDefense) {
    const defs = alive.filter((b) => BUILDINGS[b.type].defense);
    if (defs.length) return nearest(u, defs);
  }
  return nearest(u, alive) || nearest(u, foes);
}

/** Prioridades de los invasores (ver ENEMIES[*].target en data.js). */
function enemyPriority(u, foes) {
  if (!foes.length) return null;
  const by = {
    heaviest: () => nearest(u, foes.filter((o) => o.maxHp >= 300).concat()) || nearest(u, foes),
    fragile: () => nearest(u, foes.filter((o) => o.maxHp <= 90)) || nearest(u, foes),
    air: () => nearest(u, foes.filter((o) => o.air)) || nearest(u, foes),
    cluster: () => foes.reduce((best, o) => {
      const n = foes.filter((p) => dist(o.x, o.y, p.x, p.y) < 1.6).length;
      return !best || n > best.n ? { o, n } : best;
    }, null).o,
    strongest: () => foes.reduce((a, b) => (b.hp > a.hp ? b : a)),
    nearest: () => nearest(u, foes),
  };
  return (by[u.st.target] || by.nearest)();
}

// ================= MOVIMIENTO =================

/** Coste de paso para la infantería: edificios bloquean; barreras se pueden atravesar rompiéndolas. */
function navCost(x, y) {
  const v = battle.nav[y * N + x];
  return v === 0 ? 1 : v === 1 ? 6 : Infinity;
}

/** Recalcula la rejilla de navegación (0 libre, 1 barrera, 2 edificio). */
function rebuildNav() {
  const g = new Uint8Array(N * N);
  for (const b of battle.buildings) {
    if (!b.alive || isDecor(b)) continue;
    const s = BUILDINGS[b.type].size, v = b.type === 'barrier' ? 1 : 2;
    for (let x = b.x; x < b.x + s; x++) for (let y = b.y; y < b.y + s; y++) g[y * N + x] = v;
  }
  battle.nav = g;
  battle.navVersion = (battle.navVersion || 0) + 1;
}

function computePath(u) {
  const t = u.target, tp = targetPos(t), r = u.st.range;
  const goal = (x, y) => (isUnit(t) ? dist(x + 0.5, y + 0.5, t.x, t.y) : rectDist(x + 0.5, y + 0.5, t)) <= r + 0.2;
  const cost = (x, y) => (goal(x, y) ? 1 : navCost(x, y));
  const p = astar(u.x, u.y, cost, goal, tp.x, tp.y, 1800);
  u.path = p ? p.slice(1).map((n) => ({ x: n.x + 0.5, y: n.y + 0.5 })) : [];
  u.navVersion = battle.navVersion;
}

function barrierAt(x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  return battle.buildings.find((b) => b.alive && b.type === 'barrier' && b.x === tx && b.y === ty) || null;
}

function moveUnit(u, dt) {
  const tp = targetPos(u.target);
  let wx = tp.x, wy = tp.y;
  if (!u.air) {
    u.repath -= dt;
    if (u.repath <= 0 || u.navVersion !== battle.navVersion || u.pathTarget !== u.target) {
      computePath(u); u.repath = 1.5; u.pathTarget = u.target;
    }
    if (u.path.length) {
      const n = u.path[0];
      if (dist(u.x, u.y, n.x, n.y) < 0.15) u.path.shift();
      if (u.path.length) { wx = u.path[0].x; wy = u.path[0].y; }
    }
  }
  const d = dist(u.x, u.y, wx, wy) || 1;
  const step = u.st.speed * dt;
  const nx = u.x + ((wx - u.x) / d) * step, ny = u.y + ((wy - u.y) / d) * step;
  if (!u.air && u.team === 'att' && u.target.type !== 'barrier') {
    const w = barrierAt(nx, ny);
    if (w) { u.target = w; return; }
  }
  if (Math.abs(nx - u.x - (ny - u.y)) > 0.001) u.facing = nx - u.x - (ny - u.y) > 0 ? 1 : -1;
  u.x = nx; u.y = ny;
  u.moving = true;
  u.walkPhase += dt * (6 + u.st.speed * 4);
}

/** Separación: las unidades se empujan un poco para no amontonarse. */
function separate(dt) {
  const us = battle.units;
  for (let i = 0; i < us.length; i++) {
    const a = us[i];
    if (!a.alive || a.air) continue;
    for (let j = i + 1; j < us.length; j++) {
      const b = us[j];
      if (!b.alive || b.air) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = 0.45 * ((a.boss || b.boss) ? 2.5 : 1);
      if (d > 0.0001 && d < min) {
        const k = ((min - d) / d) * 0.5 * Math.min(1, dt * 10);
        a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
      }
    }
  }
}

// ================= ACTUALIZACIÓN =================

/** Avanza todas las unidades. */
function updateUnits(dt) {
  for (const u of battle.units) {
    u.flash = Math.max(0, u.flash - dt);
    u.push.x *= Math.max(0, 1 - dt * 10); u.push.y *= Math.max(0, 1 - dt * 10);
    u.atkT += dt;
    if (u.jump > 0) { u.jumpV = (u.jumpV || 0) - 900 * dt; u.jump = Math.max(0, u.jump + u.jumpV * dt); }
    if (u.scale !== 1) u.scale += (1 - u.scale) * Math.min(1, dt * 8);
    if (!u.alive) { u.deadT += dt; continue; }
    if (u.spawnLock > 0) { u.spawnLock -= dt; continue; }
    if (u.pending) { u.pending.t -= dt; if (u.pending.t <= 0) { fireAttack(u, u.pending.target); u.pending = null; } continue; }
    if (!u.target || !u.target.alive) { u.target = findTarget(u); u.path = []; }
    else if (u.team === 'att' && !isUnit(u.target) && (u.retarget = (u.retarget || 0) - dt) <= 0) {
      u.retarget = 0.6;
      const foe = nearest(u, battle.units.filter((o) => o.alive && o.team === 'def' && canHit(u, o) && dist(u.x, u.y, o.x, o.y) < 2.5));
      if (foe && u.type !== 'tank') u.target = foe;
    }
    if (!u.target) { u.moving = false; continue; }
    if (distTo(u, u.target) > u.st.range) { moveUnit(u, dt); continue; }
    u.moving = false;
    const tp = targetPos(u.target);
    if (Math.abs(tp.x - u.x - (tp.y - u.y)) > 0.01) u.facing = tp.x - u.x - (tp.y - u.y) > 0 ? 1 : -1;
    u.cd -= dt;
    if (u.cd <= 0) { u.cd = 1 / u.st.attackRate; u.atkT = 0; u.pending = { t: WINDUP, target: u.target }; }
  }
  separate(dt);
  battle.units = battle.units.filter((u) => u.alive || u.deadT < 0.6);
}

/** Lanza el ataque al terminar la anticipación. */
function fireAttack(u, t) {
  if (!t.alive) return;
  const tp = targetPos(t), st = u.st, mz = muzzleHeight(u.type);
  const kind = st.projectile || (st.range <= 1.2 ? 'melee' : 'bullet');
  if (kind === 'melee') {
    applyHit(u, t, tp);
    burstParticles('spark', tp.x, tp.y, 4, { z: 14, up: 50, spread: 1 });
    sfx(u.body === 'organic' ? 'roar' : 'hit');
    return;
  }
  const tz = isUnit(t) ? (AIR_Z[t.type] || 0) + 12 : 18;
  fireProjectile(u.x, u.y, mz, tp.x, tp.y, tz, kind, () => applyHit(u, t, tp));
  if (kind === 'bullet') spawnParticle('shell', u.x, u.y, { z: mz - 4, vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.5) * 1.5, vz: 80 });
  sfx(kind === 'bullet' ? (u.type === 'sniper' ? 'sniper' : 'shot') : kind === 'plasma' ? 'laser' : kind === 'grenade' ? 'thump' : 'cannon');
}

/** Multiplicador piedra-papel-tijera. */
function bonusMult(bonus, t) {
  if (!bonus) return 1;
  if (isUnit(t)) return bonus[t.type] || 1;
  if (t.type === 'barrier') return bonus.barrier || 1;
  return bonus.building || 1;
}

function applyHit(u, t, p) {
  const st = u.st;
  if (!st.splash) { damage(t, st.damage * bonusMult(st.bonus, t), u); return; }
  explosion(p.x, p.y, st.splash, (v) => st.damage * bonusMult(st.bonus, v), u.team, u);
}

/** Explosión de área: daña unidades enemigas (y edificios si la provoca el jugador). */
function explosion(x, y, radius, dmgFn, team, src = null) {
  burstParticles('fire', x, y, 8, { spread: radius, up: 70 });
  burstParticles('blacksmoke', x, y, 4, { spread: radius * 0.6, up: 30 });
  spawnParticle('flash', x, y, { z: 10 });
  addDecal('scorch', x, y, radius);
  addShake(radius * 2);
  sfx('boom');
  for (const o of battle.units) if (o.alive && o.team !== team && dist(o.x, o.y, x, y) <= radius) damage(o, dmgFn(o), src);
  if (team === 'att') for (const b of battle.buildings) if (b.alive && !isDecor(b) && rectDist(x, y, b) <= radius * 0.6) damage(b, dmgFn(b), src);
}

/** Aplica daño a una unidad o edificio, con número flotante, parpadeo y empuje. */
function damage(t, amount, src = null) {
  if (!t.alive || amount <= 0) return;
  t.hp -= amount;
  const p = targetPos(t);
  damageNumber(p.x, p.y, isUnit(t) ? 40 + (AIR_Z[t.type] || 0) : 50, amount, isUnit(t) && t.team === 'att' ? '#ff8a80' : '#fff59d');
  if (isUnit(t)) {
    t.flash = 0.12;
    if (src) { const d = dist(src.x, src.y, t.x, t.y) || 1; t.push.x += ((t.x - src.x) / d) * 6; t.push.y += ((t.y - src.y) / d) * 3; }
  }
  if (t.hp > 0) return;
  t.alive = false;
  if (isUnit(t)) unitDeath(t);
  else emit('buildingDestroyed', t);
}

/** Muerte: orgánicos se desintegran; robots y ciborgs explotan con chispas y piezas; humanos caen. */
function unitDeath(u) {
  const z = (AIR_Z[u.type] || 0) + 10;
  if (u.body === 'organic') {
    burstParticles('goo', u.x, u.y, 14, { z, up: 90 });
    burstParticles('dust', u.x, u.y, 6, { z: 5, up: 20 });
    sfx('roar');
  } else if (u.body === 'robot' || u.body === 'cyborg') {
    burstParticles('spark', u.x, u.y, 16, { z, up: 140, spread: 2 });
    burstParticles('debris', u.x, u.y, u.boss ? 30 : 8, { z, up: 160, spread: 2 });
    burstParticles('blacksmoke', u.x, u.y, 4, { z, up: 30 });
    spawnParticle('flash', u.x, u.y, { z });
    addShake(u.boss ? 12 : 2);
    sfx('boom');
  } else {
    burstParticles('dust', u.x, u.y, 6, { z: 4, up: 30 });
  }
  if (u.boss) emit('bossDown', u);
}

// ================= TORRETAS =================

function updateTurrets(dt) {
  for (const b of battle.buildings) {
    if (!b.alive || !BUILDINGS[b.type].defense) continue;
    const ts = turretStats(b.level), c = targetPos(b);
    b.recoil = Math.max(0, (b.recoil || 0) - dt * 4);
    const t = nearest({ x: c.x, y: c.y }, battle.units.filter((u) => u.alive && u.team === 'att' && dist(u.x, u.y, c.x, c.y) <= ts.range));
    if (!t) continue;
    const want = Math.atan2(t.y - c.y, t.x - c.x);
    let da = want - (b.angle ?? want);
    da = Math.atan2(Math.sin(da), Math.cos(da));
    b.angle = (b.angle ?? want) + da * Math.min(1, dt * 8);
    b.cd = (b.cd || 0) - dt;
    if (b.cd > 0 || Math.abs(da) > 0.5) continue;
    b.cd = 1 / ts.fireRate;
    b.recoil = 1;
    const tz = (AIR_Z[t.type] || 0) + 12;
    if (ts.kind === 'laser') {
      battle.beams.push({ x: c.x, y: c.y, z: 30, tx: t.x, ty: t.y, tz, t: 0 });
      damage(t, ts.damage, b); sfx('laser');
    } else if (ts.kind === 'missile') {
      fireProjectile(c.x, c.y, 30, t.x, t.y, tz, 'missile', () => explosion(t.x, t.y, ts.splash, () => ts.damage, 'def', b));
      sfx('rocket');
    } else {
      fireProjectile(c.x, c.y, 26, t.x, t.y, tz, 'bullet', () => damage(t, ts.damage, b));
      sfx('mg');
    }
  }
}

// ================= PROYECTILES =================

const SPEED = { bullet: 22, shell: 14, grenade: 6, plasma: 9, missile: 8 };

function fireProjectile(x, y, z, tx, ty, tz, kind, onHit) {
  const dur = Math.max(0.08, dist(x, y, tx, ty) / SPEED[kind]);
  battle.projectiles.push({ x, y, z, tx, ty, tz, kind, t: 0, dur, onHit, arc: kind === 'grenade' ? 60 : kind === 'missile' ? 30 : kind === 'shell' ? 12 : 0 });
}

/** Posición actual de un proyectil (con arco). */
function projectilePos(p) {
  const k = Math.min(1, p.t / p.dur);
  return { x: p.x + (p.tx - p.x) * k, y: p.y + (p.ty - p.y) * k, z: p.z + (p.tz - p.z) * k + Math.sin(k * Math.PI) * p.arc };
}

function updateProjectiles(dt) {
  for (const p of battle.projectiles) {
    p.t += dt;
    if (p.kind === 'missile' || p.kind === 'shell') { const q = projectilePos(p); spawnParticle('smoke', q.x, q.y, { z: q.z, size: 3, life: 0.6 }); }
    if (p.t >= p.dur && !p.done) {
      p.done = true;
      if (!battle.ended) p.onHit();
      if (p.kind !== 'bullet') burstParticles('spark', p.tx, p.ty, 5, { z: p.tz, up: 60 });
      if (p.kind === 'shell' || p.kind === 'grenade') addDecal('crater', p.tx, p.ty, 0.6);
    }
  }
  battle.projectiles = battle.projectiles.filter((p) => !p.done);
  for (const b of battle.beams) b.t += dt;
  battle.beams = battle.beams.filter((b) => b.t < 0.15);
}

return { battle, isUnit, isDecor, countable, rectDist, targetPos, spawnUnit, rebuildNav, updateUnits, explosion, damage, updateTurrets, fireProjectile, projectilePos, updateProjectiles };
})();

// ===== waves.js =====
__mods["waves.js"] = (function () {
// waves.js — Oleadas de invasores que caen del cielo en cápsulas de aterrizaje (escalonadas, con humo,
// impacto, cráter y sacudida). El jefe desciende bajo la sombra de una nave nodriza.
const { CONFIG, BUILDINGS } = __mods["data.js"];
const { battle, spawnUnit, isDecor } = __mods["combat-ai.js"];
const { spawnParticle, burstParticles, addDecal } = __mods["fx/particles.js"];
const { addShake, gridToWorld } = __mods["render/isometric.js"];
const { PAL, OUTLINE_W } = __mods["render/palette.js"];
const { sfx } = __mods["audio.js"];
const { emit } = __mods["utils.js"];

const N = CONFIG.gridSize;
const FALL = 1.1;      // segundos de caída de una cápsula
const START_AFTER = 8; // si el jugador no despliega, la primera oleada llega igual

/** Prepara las oleadas del campamento. */
function initWaves(enemy) {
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
function updateWaves(dt, elapsed) {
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
const wavesPending = () => battle.waves.some((w) => !w.launched) || battle.pods.some((p) => !p.landed);

/** Dibuja las cápsulas que caen (encima de todo) y la sombra de la nave nodriza. */
function drawPods(ctx) {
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
function rebuildNoDeploy() {
  const g = new Uint8Array(N * N);
  for (const b of battle.buildings) {
    if (!b.alive || isDecor(b)) continue;
    const s = BUILDINGS[b.type].size;
    for (let x = b.x - 1; x <= b.x + s; x++) for (let y = b.y - 1; y <= b.y + s; y++) if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = 1;
  }
  battle.noDeploy = g;
}

return { initWaves, updateWaves, wavesPending, drawPods, rebuildNoDeploy };
})();

// ===== enemy.js =====
__mods["enemy.js"] = (function () {
// enemy.js — Campamentos invasores procedurales (rivales y campaña), oleadas de defensores,
// ataques simulados recibidos y ranking ficticio.
const { CONFIG, BUILDINGS, ENEMIES, CAMPAIGN, buildingHp, ENEMY_PREFIX, ENEMY_SUFFIX, FAKE_NAMES } = __mods["data.js"];
const { state, completedOf, hqLevel } = __mods["state.js"];
const { mulberry32, randInt, pick, emit } = __mods["utils.js"];
const { canPlace } = __mods["map.js"];

/**
 * Genera un campamento invasor. La misma semilla produce siempre el mismo campamento.
 * opts: { name, boss, chapter } para la campaña.
 */
function generateEnemy(level, seed, opts = {}) {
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
  add('hq', c, c, Math.min(5, 1 + Math.floor(level / 2)));
  const r = Math.min(6, 3 + Math.floor(level / 3));
  const lo = c - r, hi = c + 2 + r;
  const spots = [[lo + 1, lo + 1], [hi - 2, hi - 2], [hi - 2, lo + 1], [lo + 1, hi - 2], [c, lo + 1], [c, hi - 2]];
  for (let i = 0; i < Math.min(6, Math.ceil(level / 2)); i++) add('turret', spots[i][0], spots[i][1]);
  if (level >= 2) {
    const gap = Math.max(0.04, 0.22 - level * 0.02);
    for (let i = lo; i <= hi; i++) {
      for (const [x, y] of [[i, lo], [i, hi], [lo, i], [hi, i]]) if (rng() > gap) add('barrier', x, y, Math.min(5, 1 + Math.floor(level / 3)));
    }
  }
  placeOutside(add, rng, level, lo, hi);
  const name = opts.name || `${pick(rng, ENEMY_PREFIX)} ${pick(rng, ENEMY_SUFFIX)}`;
  return {
    name, level, seed, chapter: opts.chapter ?? null, boss: !!opts.boss,
    buildings: list,
    waves: makeWaves(rng, level, !!opts.boss),
    loot: {
      money: Math.round((180 + level * 140) * (0.8 + rng() * 0.4)),
      rations: Math.round((180 + level * 140) * (0.8 + rng() * 0.4)),
      metal: Math.round((150 + level * 120) * (0.8 + rng() * 0.4)),
    },
    trophies: 8 + level * 2,
  };
}

/** Productores, silos, criadero, radar y generador fuera del anillo; chatarra decorativa. */
function placeOutside(add, rng, level, lo, hi) {
  const want = [];
  const per = 1 + Math.floor(level / 2);
  ['hydro', 'supply', 'foundry'].forEach((t) => { for (let i = 0; i < per; i++) want.push(t); });
  for (let i = 0; i < 1 + Math.floor(level / 3); i++) want.push('depot');
  if (level >= 2) want.push('training');
  if (level >= 3) want.push('radar');
  if (level >= 4) want.push('generator');
  for (const type of want) {
    for (let tries = 0; tries < 60; tries++) {
      const x = randInt(rng, 2, CONFIG.gridSize - 5), y = randInt(rng, 2, CONFIG.gridSize - 5);
      const s = BUILDINGS[type].size;
      const insideRing = x + s > lo - 1 && x < hi + 2 && y + s > lo - 1 && y < hi + 2;
      if (!insideRing && add(type, x, y)) break;
    }
  }
  for (let i = 0; i < 8; i++) add(rng() < 0.5 ? 'container' : 'sandbags', randInt(rng, 0, CONFIG.gridSize - 1), randInt(rng, 0, CONFIG.gridSize - 1), 1);
}

/**
 * Oleadas de invasores que caen del cielo durante el ataque.
 * Devuelve [{ at: segundos desde el primer despliegue, units: [tipo...] }].
 */
function makeWaves(rng, level, boss) {
  const pool = Object.keys(ENEMIES).filter((k) => ENEMIES[k].minLevel <= level);
  const total = Math.min(16, 2 + Math.round(level * 1.3));
  const units = Array.from({ length: total }, () => pick(rng, pool));
  const waves = [];
  for (let i = 0; i < units.length; i += 4) waves.push({ at: 4 + waves.length * 16, units: units.slice(i, i + 4) });
  if (boss) waves.push({ at: 4 + waves.length * 16, units: ['titan'], boss: true });
  return waves;
}

/** Campamento de un capítulo de campaña. */
function campaignEnemy(i) {
  const ch = CAMPAIGN[i];
  return generateEnemy(ch.level, ch.seed, { name: ch.name, boss: ch.boss, chapter: i });
}

/** Tres campamentos rivales: dificultad actual, +1 y +2. */
function enemyChoices() {
  const L = state.campaign;
  return [0, 1, 2].map((i) => generateEnemy(L + i, (state.enemySeed + i * 7919 + L * 104729) >>> 0));
}

function rerollEnemies() {
  state.enemySeed = Math.floor(Math.random() * 1e9);
}

/** Nivel de defensa de la base (para los ataques simulados). */
function defenseRating() {
  const turrets = completedOf('turret').reduce((s, b) => s + b.level * 14, 0);
  const barriers = completedOf('barrier').reduce((s, b) => s + b.level, 0);
  const radar = completedOf('radar').reduce((s, b) => s + b.level * 6, 0);
  return turrets + barriers + radar + hqLevel() * 8;
}

/** Ataques recibidos mientras el jugador estaba fuera. Aplica pérdidas pequeñas y devuelve reportes. */
function simulateRaids(elapsedMs) {
  const minutes = elapsedMs / 60000;
  if (minutes < CONFIG.raidMinMinutes || state.player.level < 2) return [];
  const rng = mulberry32(Date.now() >>> 0);
  const n = Math.min(3, 1 + Math.floor(minutes / 120));
  const reports = [];
  for (let i = 0; i < n; i++) {
    const power = (12 + state.player.level * 9) * (0.6 + rng() * 0.8);
    const defense = defenseRating() * (0.7 + rng() * 0.6);
    const rep = { name: `Oleada ${pick(rng, ENEMY_SUFFIX)}`, repelled: defense >= power, lost: {}, trophies: 0 };
    if (rep.repelled) rep.trophies = 4;
    else {
      const pct = 0.02 + rng() * 0.03;
      for (const r of ['money', 'rations', 'metal']) { rep.lost[r] = Math.floor(state.res[r] * pct); state.res[r] -= rep.lost[r]; }
      rep.trophies = -Math.min(6, state.player.trophies);
    }
    state.player.trophies += rep.trophies;
    reports.push(rep);
  }
  emit('res');
  return reports;
}

/** Ranking local de comandantes ficticios. */
function rankingList() {
  const rng = mulberry32((state.createdAt % 1e9) >>> 0);
  const days = (Date.now() - state.createdAt) / 86400000;
  const rows = FAKE_NAMES.map((name) => {
    const trophies = Math.floor(randInt(rng, 10, 700) + randInt(rng, 5, 45) * days);
    return { name, trophies, level: 1 + Math.floor(trophies / 70), me: false };
  });
  rows.push({ name: 'Tú', trophies: state.player.trophies, level: state.player.level, me: true });
  return rows.sort((a, b) => b.trophies - a.trophies);
}

return { generateEnemy, campaignEnemy, enemyChoices, rerollEnemies, defenseRating, simulateRaids, rankingList };
})();

// ===== combat.js =====
__mods["combat.js"] = (function () {
// combat.js — Núcleo del ataque: inicio, despliegue, bombardeo aéreo, derrumbe de edificios, cámara lenta,
// fin del combate con estrellas, botín, trofeos y avance de campaña.
const { CONFIG, BUILDINGS, TROOPS, SCALE } = __mods["data.js"];
const { state, addRes, addXp, incStat, bestLevelOf, lootBonus, troopDamageBonus } = __mods["state.js"];
const { battle, spawnUnit, rebuildNav, updateUnits, updateTurrets, updateProjectiles, countable, isDecor, explosion } = __mods["combat-ai.js"];
const { initWaves, updateWaves, rebuildNoDeploy, wavesPending } = __mods["waves.js"];
const { rerollEnemies } = __mods["enemy.js"];
const { burstParticles, spawnParticle, addDecal, clearParticles } = __mods["fx/particles.js"];
const { addShake } = __mods["render/isometric.js"];
const { emit, on } = __mods["utils.js"];
const { sfx } = __mods["audio.js"];

const N = CONFIG.gridSize;

/** Empieza un ataque contra un campamento generado. */
function startBattle(enemy) {
  clearParticles();
  Object.assign(battle, {
    active: true, ended: false, result: null, enemy, elapsed: 0,
    timeLeft: CONFIG.attackSeconds, timeScale: 1, slowmo: 0,
    buildings: enemy.buildings.map((b) => ({ ...b })),
    units: [], projectiles: [], beams: [], unitId: 1,
    armyAtStart: { ...state.army }, reserve: { ...state.army },
    troopLvl: Math.max(1, bestLevelOf('training')), dmgBonus: troopDamageBonus(),
    airstrikes: bestLevelOf('helipad') > 0 ? 1 : 0, strike: null,
    deployed: 0, hqDown: false, boss: null,
  });
  battle.total = battle.buildings.filter(countable).length;
  battle.selected = firstAvailable();
  rebuildNav();
  rebuildNoDeploy();
  initWaves(enemy);
  emit('battleStart');
}

function firstAvailable() {
  return Object.keys(TROOPS).find((t) => battle.reserve[t] > 0) || null;
}

function destructionPct() {
  if (!battle.total) return 100;
  return (battle.buildings.filter((b) => countable(b) && !b.alive).length / battle.total) * 100;
}

/** Despliega la tropa seleccionada: baja desde el aire con polvo al tocar suelo. */
function deployAt(gx, gy) {
  if (!battle.active || battle.ended) return null;
  const type = battle.selected;
  if (!type || !battle.reserve[type]) return 'No te quedan tropas de ese tipo';
  const x = Math.floor(gx), y = Math.floor(gy);
  if (x < 0 || y < 0 || x >= N || y >= N) return 'Despliega dentro del mapa';
  if (battle.noDeploy[y * N + x]) return 'Demasiado cerca de las estructuras (zona roja)';
  battle.reserve[type]--;
  const u = spawnUnit(type, 'att', gx, gy, battle.troopLvl, battle.dmgBonus);
  u.jump = 40; u.jumpV = 0; u.scale = 0.8;
  burstParticles('dust', gx, gy, 5, { up: 25, spread: 0.8 });
  battle.deployed++;
  sfx(type === 'tank' ? 'engine' : 'deploy');
  if (!battle.reserve[type]) battle.selected = firstAvailable();
  emit('battleHud');
  return null;
}

/** Bombardeo del helipuerto sobre (gx, gy): un helicóptero cruza y suelta bombas. */
function callAirstrike(gx, gy) {
  if (!battle.active || battle.ended || battle.airstrikes <= 0) return 'No hay bombardeo disponible';
  battle.airstrikes--;
  battle.strike = { x: gx, y: gy, t: 0, hx: gx - 14, dropped: 0 };
  sfx('heli');
  emit('battleHud');
  return null;
}

function updateAirstrike(dt) {
  const s = battle.strike;
  if (!s) return;
  s.t += dt;
  s.hx += dt * 11;
  if (s.t > 1.1 && s.dropped < 4 && s.t > 1.1 + s.dropped * 0.15) {
    s.dropped++;
    const ox = (Math.random() - 0.5) * 2.2, oy = (Math.random() - 0.5) * 2.2;
    const lvl = bestLevelOf('helipad');
    const dmg = BUILDINGS.helipad.airstrike * Math.pow(SCALE.damage, lvl - 1) / 2;
    explosion(s.x + ox, s.y + oy, 1.6, () => dmg, 'att');
  }
  if (s.t > 3) battle.strike = null;
}

/** Edificio destruido: derrumbe con polvo, escombros, cráter y sacudida. El Cuartel General activa cámara lenta. */
on('buildingDestroyed', (b) => {
  if (!battle.active) return;
  const s = BUILDINGS[b.type].size;
  const c = { x: b.x + s / 2, y: b.y + s / 2 };
  b.collapseT = 0;
  burstParticles('dust', c.x, c.y, 10 + s * 6, { spread: s, up: 40 });
  burstParticles('debris', c.x, c.y, 6 + s * 4, { spread: s, up: 150, z: 20 });
  burstParticles('blacksmoke', c.x, c.y, 3 + s, { spread: s * 0.5, up: 20, z: 20 });
  spawnParticle('flash', c.x, c.y, { z: 20 });
  addDecal('crater', c.x, c.y, s * 0.8);
  addShake(2 + s * 2);
  sfx(b.type === 'barrier' ? 'hit' : 'collapse');
  if (b.type === 'hq') { battle.hqDown = true; battle.slowmo = 1.2; }
  rebuildNav();
  rebuildNoDeploy();
  emit('battleHud');
});

/** Humo y fuego en edificios dañados. */
function damageFx(dt) {
  for (const b of battle.buildings) {
    if (isDecor(b)) continue;
    if (b.collapseT !== undefined) b.collapseT += dt;
    if (!b.alive || b.hp > b.maxHp * 0.5) continue;
    const s = BUILDINGS[b.type].size;
    if (Math.random() < dt * 3) spawnParticle(b.hp < b.maxHp * 0.25 ? 'blacksmoke' : 'smoke', b.x + s / 2, b.y + s / 2, { z: 30 });
    if (b.hp < b.maxHp * 0.25 && Math.random() < dt * 6) spawnParticle('fire', b.x + s / 2 + (Math.random() - 0.5) * s * 0.6, b.y + s / 2, { z: 20 });
  }
}

/** Avanza la simulación dt segundos reales. Devuelve el dt escalado (para partículas). */
function updateBattle(dt) {
  if (!battle.active) return dt;
  battle.slowmo = Math.max(0, battle.slowmo - dt);
  battle.timeScale = battle.slowmo > 0 ? 0.3 : 1;
  const sdt = dt * battle.timeScale;
  if (battle.ended) { updateProjectiles(sdt); return sdt; }
  battle.elapsed += dt;
  battle.timeLeft -= dt;
  updateWaves(sdt, battle.elapsed);
  updateUnits(sdt);
  updateTurrets(sdt);
  updateProjectiles(sdt);
  updateAirstrike(sdt);
  damageFx(sdt);
  checkEnd();
  return sdt;
}

function checkEnd() {
  const attackersAlive = battle.units.some((u) => u.team === 'att' && u.alive);
  const reserveLeft = Object.values(battle.reserve).some((v) => v > 0);
  const lost = battle.deployed > 0 && !attackersAlive && !reserveLeft;
  const won = destructionPct() >= 100 && (!battle.enemy.boss || (!wavesPending() && !battle.units.some((u) => u.boss && u.alive)));
  if (won || battle.timeLeft <= 0 || lost) endBattle();
}

/** Termina el ataque: estrellas, botín, XP, trofeos y campaña. */
function endBattle() {
  if (!battle.active || battle.ended) return;
  battle.ended = true;
  const pct = Math.floor(destructionPct());
  const bossOk = !battle.enemy.boss || (battle.boss && !battle.boss.alive);
  const stars = (pct >= 50 ? 1 : 0) + (battle.hqDown ? 1 : 0) + (pct >= 100 && bossOk ? 1 : 0);
  const e = battle.enemy;
  const loot = {};
  const k = 1 + lootBonus();
  for (const r of ['money', 'rations', 'metal']) loot[r] = addRes(r, Math.floor(((e.loot[r] * pct) / 100) * k));
  const xp = Math.round(10 + pct / 2 + stars * 20 + e.level * 3);
  const trophies = stars > 0 ? Math.round((e.trophies * stars) / 3) : -Math.min(5, state.player.trophies);
  const credits = stars === 3 ? 2 : 0;
  state.player.trophies += trophies;
  state.res.credits += credits;
  addXp(xp);
  incStat('attacks');
  incStat('destroyed', battle.buildings.filter((b) => countable(b) && !b.alive).length);
  let chapterDone = false;
  if (stars > 0) {
    incStat('wins');
    state.campaign = Math.max(state.campaign, e.level + 1);
    if (e.chapter !== null && e.chapter === state.campaignDone) { state.campaignDone++; chapterDone = true; }
  }
  if (stars === 3) incStat('perfect');
  returnSurvivors();
  if (e.chapter === null) rerollEnemies();
  battle.result = { stars, pct, loot, xp, trophies, credits, win: stars > 0, chapterDone, chapter: e.chapter };
  sfx(stars > 0 ? 'victory' : 'defeat');
  emit('battleEnd', battle.result);
}

function returnSurvivors() {
  for (const [t, n] of Object.entries(battle.armyAtStart)) state.army[t] -= n;
  for (const [t, n] of Object.entries(battle.reserve)) state.army[t] += n;
  for (const u of battle.units) if (u.team === 'att' && u.alive) state.army[u.type]++;
  battle.reserve = {};
  emit('army');
}

function exitBattle() {
  battle.active = false;
  clearParticles();
  emit('battleExit');
}

return { startBattle, destructionPct, deployAt, callAirstrike, updateBattle, endBattle, exitBattle };
})();

// ===== missions.js =====
__mods["missions.js"] = (function () {
// missions.js — Misiones/logros con recompensa en créditos y tutorial guiado de 5 pasos.
const { MISSIONS, TUTORIAL_STEPS } = __mods["data.js"];
const { state, statValue } = __mods["state.js"];
const { emit } = __mods["utils.js"];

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
  state.res.credits += m.credits;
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
      state.res.credits += 10;
      emit('toast', '¡Tutorial completado! +10 créditos');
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

return { missionStatus, claimMission, claimableCount, currentTutorial, checkTutorial, skipTutorial, restartTutorial };
})();

// ===== campaign.js =====
__mods["campaign.js"] = (function () {
// campaign.js — Campaña PvE: estado de los capítulos, mapa del archipiélago dibujado por código y diálogos.
const { CAMPAIGN, CHARACTERS } = __mods["data.js"];
const { state } = __mods["state.js"];
const { characterPortrait } = __mods["render/icons.js"];
const { makeDomCanvas, valueNoise, fbm } = __mods["render/textures.js"];
const { PAL } = __mods["render/palette.js"];
const { qs } = __mods["utils.js"];
const { sfx } = __mods["audio.js"];

/** Posición (0–1) de cada campamento en el mapa de campaña. */
const NODE_POS = [
  [0.12, 0.78], [0.24, 0.62], [0.2, 0.4], [0.34, 0.26], [0.48, 0.42],
  [0.56, 0.66], [0.68, 0.5], [0.74, 0.28], [0.86, 0.44], [0.88, 0.16],
];

/** 'done' | 'open' | 'locked' */
function chapterStatus(i) {
  if (i < state.campaignDone) return 'done';
  return i === state.campaignDone ? 'open' : 'locked';
}

let mapURL = null;

/** Imagen del archipiélago con la ruta de la campaña (se genera una vez). */
function campaignMapURL() {
  if (mapURL) return mapURL;
  const W = 560, H = 300, c = makeDomCanvas(W, H), g = c.getContext('2d');
  const nz = valueNoise(4242);
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const n = fbm(nz, x / 70, y / 70, 4);
      // Más tierra cerca de la ruta
      let near = 0;
      for (const [px, py] of NODE_POS) near = Math.max(near, 1 - Math.hypot(x / W - px, (y / H - py) * 0.55) * 5);
      const v = n * 0.75 + near * 0.45;
      const i = (y * W + x) * 4;
      const col = v > 0.62 ? [121, 180, 74] : v > 0.58 ? [236, 217, 160] : v > 0.5 ? [72, 160, 220] : [44, 112, 180];
      const shadeK = v > 0.62 ? 1 - (v - 0.62) * 0.6 : 1;
      img.data[i] = col[0] * shadeK; img.data[i + 1] = col[1] * shadeK; img.data[i + 2] = col[2] * shadeK; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3;
  g.beginPath();
  NODE_POS.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)));
  g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(120,40,90,0.5)'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const x = (i * 97) % W, y = (i * 53) % H; g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.stroke(); }
  mapURL = c.toDataURL();
  void PAL;
  return mapURL;
}

// ================= DIÁLOGOS =================

let queue = null;

/** Muestra una conversación línea a línea. onDone se llama al terminar. */
function playDialogue(lines, onDone) {
  queue = { lines, i: 0, onDone };
  qs('#dialog').classList.remove('hidden');
  showLine();
}

function showLine() {
  const [who, text] = queue.lines[queue.i];
  const ch = CHARACTERS[who];
  const box = qs('#dialog');
  box.className = `dialog side-${ch.side}`;
  box.innerHTML = `
    <img class="portrait" src="${characterPortrait(who)}" alt="">
    <div class="bubble"><b>${ch.name}</b><p>${text}</p>
      <button class="btn ok" data-act="dialogNext">${queue.i < queue.lines.length - 1 ? 'Siguiente' : 'Entendido'}</button></div>`;
  sfx(who === 'titan' ? 'radio' : 'click');
}

/** Avanza el diálogo (lo llama el botón). */
function nextDialogue() {
  if (!queue) return;
  queue.i++;
  if (queue.i < queue.lines.length) return showLine();
  const done = queue.onDone;
  queue = null;
  qs('#dialog').classList.add('hidden');
  done?.();
}

const dialogueOpen = () => !!queue;

/** Número de capítulos. */
const chapterCount = () => CAMPAIGN.length;

return { NODE_POS, chapterStatus, campaignMapURL, playDialogue, nextDialogue, dialogueOpen, chapterCount };
})();

// ===== world/terrain.js =====
__mods["world/terrain.js"] = (function () {
// world/terrain.js — Generación del mapa por semilla y su dibujo en una capa cacheada.
// Centro jugable 30×30; alrededor, terreno decorativo: mar con playa (suroeste), pista de aterrizaje y río
// (sureste), colinas con acantilados y bosque (noroeste), bosque con hangares (noreste) y niebla en el borde.
const { CONFIG } = __mods["data.js"];
const { PAL } = __mods["render/palette.js"];
const { TILE_W, TILE_H, gridToWorld } = __mods["render/isometric.js"];
const { makeCanvas, valueNoise, fbm, fillPoly } = __mods["render/textures.js"];
const { box, quonset, isoP } = __mods["render/shapes.js"];
const { shade, mulberry32, clamp } = __mods["utils.js"];

const N = CONFIG.gridSize, B = CONFIG.worldBorder;
const LO = -B, HI = N + B;
const ELEV = 14; // píxeles por nivel de altura

/** Tipo y altura de cada casilla del mundo. */
function classify(gx, gy, nz, mode) {
  const inside = gx >= 0 && gy >= 0 && gx < N && gy < N;
  const n = fbm(nz, gx * 0.18, gy * 0.18, 3);
  if (inside) return { k: mode === 'enemy' && n > 0.62 ? 'scorch' : n > 0.7 ? 'dry' : 'grass', e: 0, n };
  if (gy >= N) {
    const shore = N + 1.5 + n * 2.5;
    if (gy > shore + 3) return { k: 'deep', e: 0, n };
    if (gy > shore) return { k: 'water', e: 0, n };
    return { k: 'sand', e: 0, n };
  }
  if (gx >= N) {
    const river = N + 5 + Math.sin(gy * 0.35) * 1.2;
    if (Math.abs(gx - river) < 1.1) return { k: 'water', e: 0, n };
    if (Math.abs(gx - river) < 1.6) return { k: 'sand', e: 0, n };
    if (gx >= N + 1 && gx <= N + 2 && gy >= 2 && gy <= N - 3) return { k: 'strip', e: 0, n };
    return { k: gx > river ? 'forest' : 'grass', e: 0, n };
  }
  if (gx < 0) {
    const e = clamp(Math.floor(-gx / 3 + n * 1.6 - 0.4), 0, 3);
    return { k: e >= 2 ? 'rock' : n > 0.45 ? 'forest' : 'grass', e, n };
  }
  const e = clamp(Math.floor((-gy - 4) / 3 + n), 0, 2);
  return { k: -gy > 3 && n > 0.38 ? 'forest' : 'grass', e, n };
}

/** Color de la parte superior de una casilla. */
function tileColor(t, gx, gy, mode) {
  const v = (t.n - 0.5) * 0.18 + (((gx * 7 + gy * 13) % 5) - 2) * 0.012;
  const enemyTint = mode === 'enemy';
  switch (t.k) {
    case 'grass': case 'forest': return shade(enemyTint ? '#8aa646' : PAL.grass, v);
    case 'dry': return shade(enemyTint ? '#a99c5a' : '#9cc256', v);
    case 'scorch': return shade('#6e6250', v);
    case 'sand': return shade(PAL.sand, v * 0.5);
    case 'water': return shade(PAL.water, v * 0.4);
    case 'deep': return shade(PAL.waterDeep, v * 0.3);
    case 'rock': return shade('#7f8a6a', v);
    case 'strip': return shade(PAL.asphalt, v * 0.3);
    default: return PAL.grass;
  }
}

/** Genera el terreno y lo dibuja en un canvas. Devuelve { canvas, ox, oy }. */
function generateTerrain(seed, mode = 'ally') {
  const nz = valueNoise(seed);
  const rng = mulberry32(seed + 5);
  const padTop = 120, pad = 40;
  const W = (HI - LO) * TILE_W + pad * 2, H = (HI - LO) * TILE_H + padTop + pad;
  const canvas = makeCanvas(W, H);
  const g = canvas.getContext('2d');
  const ox = W / 2, oy = padTop - gridToWorld(LO, LO).y;
  g.translate(ox, oy);
  g.lineJoin = 'round';
  g.fillStyle = '#9fc7d8';
  g.fillRect(-ox, -oy, W, H);
  const grid = new Map();
  for (let gx = LO; gx < HI; gx++) for (let gy = LO; gy < HI; gy++) grid.set(gx * 1000 + gy, classify(gx, gy, nz, mode));
  const get = (x, y) => grid.get(x * 1000 + y);
  // Pintado de atrás hacia delante (diagonales x + y)
  for (let s = LO * 2; s <= (HI - 1) * 2; s++) {
    for (let gx = LO; gx < HI; gx++) {
      const gy = s - gx;
      if (gy < LO || gy >= HI) continue;
      const t = get(gx, gy);
      drawTile(g, gx, gy, t, tileColor(t, gx, gy, mode), get);
      if (t.k === 'forest' && rng() < 0.75) drawTree(g, gx + 0.3 + rng() * 0.4, gy + 0.3 + rng() * 0.4, t.e * ELEV, rng);
      else if (t.k === 'grass' && (gx < 0 || gy < 0 || gx >= N) && rng() < 0.08) drawTree(g, gx + 0.5, gy + 0.5, t.e * ELEV, rng);
      else if (t.k === 'rock' && rng() < 0.25) drawRock(g, gx + 0.5, gy + 0.5, t.e * ELEV, rng);
    }
  }
  drawGroundDetails(g, nz, rng, get, mode);
  drawProps(g, mode);
  drawFog(g);
  return { canvas, ox, oy };
}

/** Casilla con su altura: caras de acantilado y cara superior. */
function drawTile(g, gx, gy, t, color, get) {
  const z = t.e * ELEV;
  const top = [isoW(gx, gy, z), isoW(gx + 1, gy, z), isoW(gx + 1, gy + 1, z), isoW(gx, gy + 1, z)];
  if (z > 0) {
    const fr = get(gx, gy + 1), rr = get(gx + 1, gy);
    if (!fr || fr.e < t.e) fillPoly(g, [isoW(gx, gy + 1, z), isoW(gx + 1, gy + 1, z), isoW(gx + 1, gy + 1, 0), isoW(gx, gy + 1, 0)], '#9a8f7c');
    if (!rr || rr.e < t.e) fillPoly(g, [isoW(gx + 1, gy, z), isoW(gx + 1, gy + 1, z), isoW(gx + 1, gy + 1, 0), isoW(gx + 1, gy, 0)], '#6f6556');
  }
  fillPoly(g, top, color, false);
  if (t.k === 'grass' || t.k === 'dry' || t.k === 'forest') {
    // Briznas de pasto
    g.strokeStyle = shade(color, -0.18); g.lineWidth = 1;
    const c = isoW(gx + 0.5, gy + 0.5, z);
    for (let i = 0; i < 3; i++) {
      const dx = ((gx * 31 + gy * 17 + i * 13) % 40) - 20, dy = ((gx * 11 + gy * 29 + i * 7) % 14) - 7;
      g.beginPath(); g.moveTo(c.x + dx, c.y + dy); g.lineTo(c.x + dx + 1, c.y + dy - 3); g.stroke();
    }
  }
  if (t.k === 'water' || t.k === 'deep') {
    const up = get(gx, gy - 1), lf = get(gx - 1, gy);
    g.strokeStyle = 'rgba(230,248,255,0.85)'; g.lineWidth = 2.5;
    if (up && up.k === 'sand') { g.beginPath(); g.moveTo(top[0].x, top[0].y + 2); g.lineTo(top[1].x, top[1].y + 2); g.stroke(); }
    if (lf && lf.k === 'sand') { g.beginPath(); g.moveTo(top[0].x, top[0].y + 2); g.lineTo(top[3].x, top[3].y + 2); g.stroke(); }
  }
  if (t.k === 'strip') {
    g.strokeStyle = '#f2f2ea'; g.lineWidth = 2;
    const a = isoW(gx + 0.5, gy, 0), b = isoW(gx + 0.5, gy + 1, 0);
    if (gy % 2 === 0) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo((a.x + b.x) / 2, (a.y + b.y) / 2); g.stroke(); }
  }
}

const isoW = (gx, gy, z = 0) => { const w = gridToWorld(gx, gy); return { x: w.x, y: w.y - z }; };

/** Árbol de dibujo animado (pino o frondoso). */
function drawTree(g, x, y, z, rng) {
  const p = isoW(x, y, z);
  g.fillStyle = 'rgba(20,40,10,0.3)';
  g.beginPath(); g.ellipse(p.x + 4, p.y + 2, 13, 6, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#6b4526'; g.fillRect(p.x - 2, p.y - 10, 4, 10);
  g.strokeStyle = PAL.outline; g.lineWidth = 1.5; g.strokeRect(p.x - 2, p.y - 10, 4, 10);
  if (rng() < 0.5) {
    for (let i = 0; i < 3; i++) {
      const w = 13 - i * 3, yy = p.y - 8 - i * 9;
      g.beginPath(); g.moveTo(p.x - w, yy); g.lineTo(p.x, yy - 14); g.lineTo(p.x + w, yy); g.closePath();
      g.fillStyle = shade(PAL.forest, i * 0.08); g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 2; g.stroke();
    }
  } else {
    for (const [dx, dy, r, k] of [[-6, -16, 8, -0.05], [6, -16, 8, -0.1], [0, -24, 10, 0.08]]) {
      g.beginPath(); g.arc(p.x + dx, p.y + dy, r, 0, Math.PI * 2);
      g.fillStyle = shade('#3f9443', k); g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 2; g.stroke();
    }
  }
}

function drawRock(g, x, y, z, rng) {
  const p = isoW(x, y, z), r = 6 + rng() * 6;
  g.beginPath(); g.ellipse(p.x, p.y - r * 0.4, r, r * 0.7, 0, 0, Math.PI * 2);
  g.fillStyle = PAL.rock; g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 2; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(p.x - r * 0.3, p.y - r * 0.7, r * 0.4, r * 0.25, 0, 0, Math.PI * 2); g.fill();
}

/** Charcos y manchas de tierra dentro de la base; valla perimetral al fondo. */
function drawGroundDetails(g, nz, rng, get, mode) {
  for (let i = 0; i < 18; i++) {
    const x = 1 + rng() * (N - 2), y = 1 + rng() * (N - 2), p = isoW(x, y);
    const puddle = rng() < 0.3;
    g.fillStyle = puddle ? 'rgba(80,140,190,0.45)' : mode === 'enemy' ? 'rgba(120,60,110,0.25)' : 'rgba(150,115,70,0.28)';
    g.beginPath(); g.ellipse(p.x, p.y, 10 + rng() * 22, 5 + rng() * 10, 0, 0, Math.PI * 2); g.fill();
    if (puddle) { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(p.x - 3, p.y - 1, 5, 2, 0, Math.PI, 0); g.stroke(); }
  }
  // Valla de alambre en los bordes del fondo
  const fence = (ax, ay, bx, by) => {
    const n = Math.round(Math.hypot(bx - ax, by - ay));
    for (let i = 0; i <= n; i++) {
      const p = isoW(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n);
      g.strokeStyle = PAL.outline; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, p.y - 16); g.stroke();
      g.strokeStyle = '#9aa4aa'; g.lineWidth = 1.5; g.stroke();
      if (i < n) {
        const q = isoW(ax + ((bx - ax) * (i + 1)) / n, ay + ((by - ay) * (i + 1)) / n);
        g.strokeStyle = 'rgba(160,170,175,0.75)'; g.lineWidth = 1;
        for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(p.x, p.y - 4 - k * 5); g.lineTo(q.x, q.y - 4 - k * 5); g.stroke(); }
      }
    }
  };
  fence(-0.3, -0.3, N + 0.3, -0.3);
  fence(-0.3, -0.3, -0.3, N + 0.3);
  // Bordillo bajo en los bordes delanteros (no tapa los edificios)
  g.strokeStyle = 'rgba(200,195,185,0.9)'; g.lineWidth = 3;
  g.beginPath(); const a = isoW(N + 0.1, -0.1), b = isoW(N + 0.1, N + 0.1), c = isoW(-0.1, N + 0.1);
  g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.stroke();
  void nz; void get;
}

/** Hangares y contenedores en el borde noreste (solo base propia). */
function drawProps(g, mode) {
  if (mode === 'enemy') return;
  g.save();
  const place = (gx, gy, fn) => { const w = gridToWorld(gx, gy); g.save(); g.translate(w.x, w.y); fn(); g.restore(); };
  place(6, -5, () => { box(g, 0, 0, 3.2, 2.4, 0, 3, PAL.concrete, 'concrete', 201); quonset(g, 0.1, 0.2, 3.1, 2.2, 3, PAL.olive); });
  place(12, -5, () => { box(g, 0, 0, 3.2, 2.4, 0, 3, PAL.concrete, 'concrete', 202); quonset(g, 0.1, 0.2, 3.1, 2.2, 3, PAL.metal); });
  place(19, -3, () => {
    const colors = [PAL.orange, PAL.blue, PAL.red, PAL.olive];
    for (let i = 0; i < 4; i++) box(g, (i % 2) * 1.1, 0, (i % 2) * 1.1 + 1, 0.6, Math.floor(i / 2) * 18, Math.floor(i / 2) * 18 + 18, colors[i], 'metal', 210 + i);
  });
  place(N + 1.2, N - 6, () => {
    // Avioneta de transporte aparcada en la pista
    const c = isoP(0.5, 0.5, 4);
    g.fillStyle = 'rgba(20,30,10,0.3)'; g.beginPath(); g.ellipse(c.x + 6, c.y + 8, 30, 10, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(c.x, c.y, 26, 7, 0.46, 0, Math.PI * 2); g.fillStyle = '#7d8f55'; g.fill(); g.strokeStyle = PAL.outline; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.ellipse(c.x - 2, c.y + 1, 7, 26, 0.46, 0, Math.PI * 2); g.fillStyle = '#6b7b48'; g.fill(); g.stroke();
  });
  g.restore();
}

/** Niebla en el borde exterior del mundo. */
function drawFog(g) {
  for (let gx = LO; gx < HI; gx++) {
    for (let gy = LO; gy < HI; gy++) {
      const d = Math.max(-gx, -gy, gx - N + 1, gy - N + 1, 0);
      const a = clamp((d - B + 4.5) / 4.5, 0, 1);
      if (a <= 0) continue;
      g.fillStyle = `rgba(190,215,228,${a * 0.9})`;
      const top = [isoW(gx, gy, 0), isoW(gx + 1, gy, 0), isoW(gx + 1, gy + 1, 0), isoW(gx, gy + 1, 0)];
      g.beginPath(); top.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.fill();
    }
  }
}

return { generateTerrain };
})();

// ===== ui.js =====
__mods["ui.js"] = (function () {
// ui.js — HUD militar, avisos, ventana modal, panel del edificio seleccionado, tutorial, HUD de batalla
// y animaciones DOM. Todos los iconos se dibujan por código (render/icons.js).
const { RESOURCES, BUILDINGS, TROOPS, TUTORIAL_STEPS, xpForLevel, scaledCost, creditsForMs, buildingCapacity } = __mods["data.js"];
const { state, session, capacity, armyHousing, armyCapacity } = __mods["state.js"];
const { fmt, fmtTime, el, qs } = __mods["utils.js"];
const { sfx } = __mods["audio.js"];
const { claimableCount, currentTutorial } = __mods["missions.js"];
const { getBuilding, checkUpgrade, sellValue, bufferMax, effectiveRate } = __mods["buildings.js"];
const { battle } = __mods["combat-ai.js"];
const { destructionPct } = __mods["combat.js"];
const { ic, iconURL, RES_ICON, costIcons, buildingPortrait, unitPortrait } = __mods["render/icons.js"];

// ================= ACCIONES (delegación de clics) =================
const uiActions = {};

/** Los elementos con data-act="nombre" llaman a uiActions[nombre](dataset, elemento). */
function registerActions(map) {
  Object.assign(uiActions, map);
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t || t.disabled) return;
  const fn = uiActions[t.dataset.act];
  if (!fn) return;
  sfx('click');
  t.classList.remove('press'); void t.offsetWidth; t.classList.add('press'); // rebote del botón
  fn(t.dataset, t);
});

const costHtml = (cost) => costIcons(cost, state.res);

/** Tres estrellas: las conseguidas brillan y las que faltan se ven apagadas. */
const starsHtml = (n) => [0, 1, 2].map((i) => `<span class="${i < n ? 'star-on' : 'star-off'}"><img src="${iconURL('xp')}" alt=""></span>`).join('');

// ================= HUD SUPERIOR =================

function initHud() {
  const res = ['money', 'rations', 'metal'].map((r) => `
    <div class="chip res" id="chip-${r}">
      ${ic(RES_ICON[r], 22, 'ico')}
      <div class="val"><b id="val-${r}">0</b><div class="cap"><i id="cap-${r}" style="background:${RESOURCES[r].color}"></i></div></div>
    </div>`).join('');
  qs('#hud').innerHTML = `
    <div class="chip lvl" id="chip-level" title="Rango y experiencia">
      <span class="star">${ic('xp', 24)}<b id="val-level">1</b></span>
      <div class="val"><small id="val-xp">0/100 XP</small><div class="cap"><i id="cap-xp" style="background:#f5c542"></i></div></div>
    </div>
    ${res}
    <div class="chip" id="chip-credits">${ic('credits', 22, 'ico')}<b id="val-credits">0</b></div>
    <div class="chip small" id="chip-trophies" title="Medallas">${ic('trophy', 20, 'ico')}<b id="val-trophies">0</b></div>
    <div class="chip small" id="chip-army" title="Ejército">${ic('army', 20, 'ico')}<b id="val-army">0</b></div>`;
  qs('#modal .x').innerHTML = ic('close', 30);
  for (const [id, icon] of [['btnBuild', 'build'], ['btnArmy', 'army'], ['btnAttack', 'attack'], ['btnMissions', 'missions'], ['btnSettings', 'settings']]) {
    qs(`#${id} .nav-ic`).src = iconURL(icon);
  }
}

function updateHud() {
  for (const r of ['money', 'rations', 'metal']) {
    const cap = capacity(r);
    qs(`#val-${r}`).textContent = fmt(state.res[r]);
    qs(`#cap-${r}`).style.width = Math.min(100, (state.res[r] / cap) * 100) + '%';
    qs(`#chip-${r}`).title = `${RESOURCES[r].name}: ${fmt(state.res[r])} / ${fmt(cap)}`;
  }
  const p = state.player;
  qs('#val-credits').textContent = fmt(state.res.credits);
  qs('#val-level').textContent = p.level;
  qs('#val-xp').textContent = `${fmt(p.xp)}/${fmt(xpForLevel(p.level))} XP`;
  qs('#cap-xp').style.width = (p.xp / xpForLevel(p.level)) * 100 + '%';
  qs('#val-trophies').textContent = p.trophies;
  qs('#val-army').textContent = `${armyHousing()}/${armyCapacity()}`;
  const n = claimableCount(), badge = qs('#missionBadge');
  badge.textContent = n;
  badge.classList.toggle('hidden', n === 0);
}

// ================= AVISOS Y ANIMACIONES =================

/** Aviso breve. kind: 'info' | 'error' | 'good'. icon: nombre de icono opcional. */
function toast(msg, kind = 'info', icon = null) {
  const t = el('div', 'toast ' + kind, `${icon ? ic(icon, 18) : ''}<span>${msg}</span>`);
  qs('#toasts').appendChild(t);
  if (kind === 'error') sfx('error');
  setTimeout(() => t.classList.add('out'), 2200);
  setTimeout(() => t.remove(), 2700);
}

function floatText(text, sx, sy, color = '#fff') {
  const f = el('div', 'float-text', text);
  f.style.left = sx + 'px'; f.style.top = sy + 'px'; f.style.color = color;
  document.body.appendChild(f);
  f.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-60px)', opacity: 0 }], { duration: 1200, easing: 'ease-out' }).onfinish = () => f.remove();
}

/** Iconos de recurso que vuelan desde el edificio hasta la barra superior. */
function flyResource(res, amount, sx, sy) {
  const target = qs(`#chip-${res}`);
  if (!target) return;
  const tr = target.getBoundingClientRect();
  const n = Math.min(7, 2 + Math.floor(amount / 80));
  for (let i = 0; i < n; i++) {
    const s = el('img', 'fly');
    s.src = iconURL(RES_ICON[res]);
    s.style.left = sx + 'px'; s.style.top = sy + 'px';
    document.body.appendChild(s);
    const dx = tr.left + 16 - sx, dy = tr.top + 14 - sy, rx = (Math.random() - 0.5) * 70;
    s.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
      { transform: `translate(calc(-50% + ${rx}px), calc(-50% - 50px)) scale(1.15)`, opacity: 1, offset: 0.3 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6)`, opacity: 0.9 },
    ], { duration: 850 + i * 70, easing: 'ease-in-out' }).onfinish = () => {
      s.remove(); target.classList.add('bump'); setTimeout(() => target.classList.remove('bump'), 180);
    };
  }
  floatText(`+${fmt(amount)}`, sx, sy - 20, '#fff');
}

function showBanner(html) {
  const b = el('div', 'banner', html);
  document.body.appendChild(b);
  setTimeout(() => b.classList.add('out'), 1800);
  setTimeout(() => b.remove(), 2400);
}

// ================= VENTANA MODAL =================
let modalRender = null;

function openModal(title, render, icon = null) {
  modalRender = render;
  qs('#modalTitle').innerHTML = `${icon ? ic(icon, 26) : ''}${title}`;
  qs('#modal').classList.remove('hidden');
  refreshModal();
  qs('#modalBody').scrollTop = 0;
}

function refreshModal() {
  if (!modalRender) return;
  const body = qs('#modalBody'), top = body.scrollTop;
  body.innerHTML = modalRender();
  body.scrollTop = top;
}

function closeModal() {
  modalRender = null;
  qs('#modal').classList.add('hidden');
}

const modalOpen = () => !!modalRender;

// ================= PANEL DEL EDIFICIO SELECCIONADO =================

function statusLine(b) {
  const d = BUILDINGS[b.type];
  if (b.build) return `${ic('timer', 15)} ${b.level === 0 ? 'Construyendo' : 'Mejorando a nivel ' + b.build.toLevel}… <b data-ends="${b.build.end}"></b>`;
  if (d.produces) return `${ic(RES_ICON[d.produces], 15)} ${fmt(effectiveRate(b))}/h · guardado ${fmt(b.stored)}/${fmt(bufferMax(b))}`;
  if (d.capacity) return `+${fmt(buildingCapacity(b.type, b.level))} de capacidad por recurso (total ${fmt(capacity('money'))})`;
  if (b.type === 'training') return `${ic('army', 15)} Ejército ${armyHousing()}/${armyCapacity()}`;
  return d.desc;
}

function renderSelPanel() {
  const panel = qs('#selPanel');
  const b = session.mode === 'home' ? getBuilding(session.selectedId) : null;
  if (!b) { panel.classList.add('hidden'); return; }
  const d = BUILDINGS[b.type];
  const upErr = checkUpgrade(b);
  const canUp = !d.decor && !b.build && b.level < 5;
  const btns = [];
  if (b.build) btns.push(`<button class="btn gem" data-act="speedUp">${ic('bolt', 16)} Acelerar ${ic('credits', 15)}<span data-gems-ends="${b.build.end}"></span></button>`);
  if (canUp) btns.push(`<button class="btn ${upErr ? 'off' : 'ok'}" data-act="upgrade">${ic('up', 16)} Mejorar ${costHtml(scaledCost(b.type, b.level + 1))}</button>`);
  if ((b.type === 'training' || b.type === 'robotworks' || b.type === 'helipad') && b.level > 0) btns.push(`<button class="btn" data-act="openArmy">${ic('army', 16)} Entrenar</button>`);
  btns.push(`<button class="btn" data-act="move">${ic('move', 16)} Mover</button>`);
  btns.push(`<button class="btn" data-act="info">${ic('info', 16)} Info</button>`);
  if (b.type !== 'hq') btns.push(`<button class="btn danger" data-act="sell">${ic('sell', 16)} Vender ${costIcons(sellValue(b))}</button>`);
  panel.innerHTML = `
    <div class="sel-head"><img class="sel-ico" src="${buildingPortrait(b.type, Math.max(1, b.level))}" alt="">
      <div><b>${d.name}</b> <small>${b.level ? 'Nivel ' + b.level : 'En construcción'}</small>
      <div class="sel-status">${statusLine(b)}</div>${canUp && upErr ? `<div class="sel-warn">${upErr}</div>` : ''}</div>
      <button class="x" data-act="deselect">${ic('close', 26)}</button></div>
    <div class="sel-actions">${btns.join('')}</div>`;
  panel.classList.remove('hidden');
}

// ================= BARRA DE COLOCACIÓN =================

function renderPlaceBar() {
  const bar = qs('#placeBar');
  const g = session.ghost;
  if (!g || (session.mode !== 'place' && session.mode !== 'move')) { bar.classList.add('hidden'); return; }
  bar.innerHTML = `<span>${session.mode === 'move' ? 'Mover' : 'Colocar'} <b>${BUILDINGS[g.type].name}</b>: toca o arrastra en el mapa</span>
    <button class="btn ok" data-act="confirmPlace" ${g.valid ? '' : 'disabled'}>${ic('check', 16)} Confirmar</button>
    <button class="btn danger" data-act="cancelPlace">${ic('close', 16)} Cancelar</button>`;
  bar.classList.remove('hidden');
}

// ================= TUTORIAL =================

function renderTutorial() {
  const box = qs('#tutorial');
  document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
  const s = currentTutorial();
  if (!s || battle.active) { box.classList.add('hidden'); return; }
  box.innerHTML = `<div class="tut-step">Orden ${state.tutorial.step + 1}/${TUTORIAL_STEPS.length}</div>
    <b>${s.title}</b><p>${s.text}</p><button class="link" data-act="skipTutorial">Saltar tutorial</button>`;
  box.classList.remove('hidden');
  if (s.highlight) qs('#' + s.highlight)?.classList.add('pulse');
}

// ================= HUD DE BATALLA =================

function renderBattleHud() {
  const hud = qs('#battleHud');
  document.body.classList.toggle('in-battle', !!battle.active);
  if (!battle.active) { hud.classList.add('hidden'); return; }
  const troops = Object.keys(TROOPS).filter((t) => (battle.reserve[t] || 0) > 0 || battle.selected === t);
  hud.innerHTML = `
    <div class="b-top">
      <div><b>${battle.enemy.name}</b> <small>Nivel ${battle.enemy.level}</small></div>
      <div class="b-stats"><span id="bTime"></span><span id="bPct"></span><span id="bStars" class="stars"></span></div>
      <div class="b-wave"><span id="bWave"></span> · ${ic('alien', 15)} <span id="bAlive"></span></div>
      <div id="bBoss" class="boss hidden"><small>TITÁN MECÁNICO</small><div class="boss-bar"><i id="bBossBar"></i></div></div>
    </div>
    <div class="b-bottom">
      <div class="b-troops">${troops.map((t) => `
        <button class="troop ${battle.selected === t && !session.airstrikeArmed ? 'sel' : ''}" data-act="selectTroop" data-type="${t}" ${battle.reserve[t] ? '' : 'disabled'}>
          <img src="${unitPortrait(t)}" alt=""><b>x${battle.reserve[t] || 0}</b></button>`).join('') || '<i>Sin tropas en reserva</i>'}
        ${battle.airstrikes > 0 || session.airstrikeArmed ? `<button class="troop strike ${session.airstrikeArmed ? 'sel' : ''}" data-act="armAirstrike"><img src="${iconURL('airstrike')}" alt=""><b>Bombardeo</b></button>` : ''}
      </div>
      <button class="btn danger" data-act="endBattle">Retirada</button>
    </div>`;
  hud.classList.remove('hidden');
  updateBattleHudLive();
}

function updateBattleHudLive() {
  if (!battle.active || !qs('#bTime')) return;
  const t = Math.max(0, Math.ceil(battle.timeLeft));
  const pct = Math.floor(destructionPct());
  const stars = (pct >= 50 ? 1 : 0) + (battle.hqDown ? 1 : 0) + (pct >= 100 ? 1 : 0);
  qs('#bTime').innerHTML = `${ic('timer', 16)} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  qs('#bPct').textContent = `${pct}%`;
  qs('#bStars').innerHTML = starsHtml(stars);
  const left = battle.waves.filter((w) => !w.launched).length;
  qs('#bWave').textContent = battle.waveClock === null ? 'Esperando contacto' : left ? `Oleada ${battle.waveIndex}/${battle.waves.length}` : 'Sin más oleadas';
  qs('#bAlive').textContent = `${battle.units.filter((u) => u.team === 'def' && u.alive).length} invasores`;
  const boss = battle.boss;
  qs('#bBoss').classList.toggle('hidden', !boss || !boss.alive);
  if (boss && boss.alive) qs('#bBossBar').style.width = (boss.hp / boss.maxHp) * 100 + '%';
}

// ================= TEMPORIZADORES EN TEXTO =================

function updateTimers() {
  const now = Date.now();
  document.querySelectorAll('[data-ends]').forEach((e) => (e.textContent = fmtTime((+e.dataset.ends - now) / 1000)));
  document.querySelectorAll('[data-gems-ends]').forEach((e) => (e.textContent = creditsForMs(+e.dataset.gemsEnds - now)));
}

return { registerActions, costHtml, starsHtml, initHud, updateHud, toast, floatText, flyResource, showBanner, openModal, refreshModal, closeModal, modalOpen, renderSelPanel, renderPlaceBar, renderTutorial, renderBattleHud, updateBattleHudLive, updateTimers };
})();

// ===== menus.js =====
__mods["menus.js"] = (function () {
// menus.js — Contenido de las ventanas: Construir, Ejército, Atacar (campaña, rivales, ranking), Misiones,
// Ajustes, Info de edificio, parcelas y reportes.
const { CONFIG, BUILDINGS, BUILD_CATEGORIES, TROOPS, ENEMIES, MISSIONS, RESOURCES, CAMPAIGN, scaledCost, buildTimeMs, maxCountFor, troopStats, productionPerHour, buildingHp } = __mods["data.js"];
const { state, session, countType, hqLevel, armyHousing, armyCapacity, bestLevelOf, armyCount } = __mods["state.js"];
const { checkBuild, checkTrain, queueTimeLeft, trainingSpeed, buildersBusy } = __mods["buildings.js"];
const { enemyChoices, rankingList, campaignEnemy } = __mods["enemy.js"];
const { missionStatus } = __mods["missions.js"];
const { chapterStatus, campaignMapURL, NODE_POS } = __mods["campaign.js"];
const { nextParcelCost, parcelUnlockable } = __mods["map.js"];
const { costHtml, openModal, starsHtml } = __mods["ui.js"];
const { ic, costIcons, buildingPortrait, unitPortrait, RES_ICON } = __mods["render/icons.js"];
const { fmt, fmtTime } = __mods["utils.js"];
const { creditsForMs } = __mods["data.js"];

// ================= CONSTRUIR =================

function buildCard(type) {
  const d = BUILDINGS[type];
  const err = checkBuild(type);
  const max = maxCountFor(type, hqLevel());
  const locked = state.player.level < d.reqLevel || max === 0;
  return `<button class="card ${err ? 'off' : ''}" data-act="pickBuild" data-type="${type}" title="${err || d.desc}">
    <img class="card-img" src="${buildingPortrait(type)}" alt="">
    <b>${d.name}</b>
    <small>${locked ? `${ic('lock', 13)} ${state.player.level < d.reqLevel ? 'Nivel ' + d.reqLevel : 'Mejora el Cuartel General'}` : `${countType(type)}/${max} · ${ic('timer', 13)} ${fmtTime(buildTimeMs(type, 1) / 1000)}`}</small>
    <div class="card-cost">${costHtml(scaledCost(type, 1))}</div>
  </button>`;
}

function openBuildMenu() {
  openModal('Construir', () => BUILD_CATEGORIES.map((c) => {
    const types = Object.keys(BUILDINGS).filter((t) => BUILDINGS[t].category === c.id);
    return `<h3>${c.name}</h3><div class="cards">${types.map(buildCard).join('')}</div>`;
  }).join('') + `<p class="hint">Ingenieros ocupados: ${buildersBusy()}/${CONFIG.builders}. Barreras y decoración no ocupan ingeniero.</p>`, 'build');
}

// ================= EJÉRCITO =================

function troopCard(type) {
  const st = troopStats(type, Math.max(1, bestLevelOf('training')));
  const err = checkTrain(type);
  const lockedBy = Object.entries(st.req).find(([bt, l]) => bestLevelOf(bt) < l);
  return `<div class="troop-card ${lockedBy ? 'off' : ''}">
    <img class="troop-img" src="${unitPortrait(type)}" alt="">
    <div class="troop-info"><b>${st.name}</b> <small>x${state.army[type] || 0} listos</small>
      <small class="desc">${st.desc}</small>
      <small>Vida ${st.hp} · Daño ${Math.round(st.damage)} · Alcance ${st.range} · Plazas ${st.housing} · ${st.timeSec}s</small></div>
    <button class="btn ${err ? 'off' : 'ok'}" data-act="train" data-type="${type}">
      ${lockedBy ? `${ic('lock', 14)} ${BUILDINGS[lockedBy[0]].name} ${lockedBy[1]}` : 'Entrenar ' + costHtml(st.cost)}</button>
  </div>`;
}

function queueHtml() {
  if (!state.trainQueue.length) return '<p class="hint">La cola de entrenamiento está vacía.</p>';
  const left = queueTimeLeft();
  return `<div class="queue">${state.trainQueue.map((q, i) =>
    `<button class="q-item" data-act="cancelTrain" data-i="${i}" title="Cancelar"><img src="${unitPortrait(q.type)}" alt=""><small>${ic('close', 12)}</small></button>`).join('')}</div>
    <p class="hint">Listo en <b data-ends="${Date.now() + left}"></b> (${trainingSpeed()} campo/s entrenando)
    <button class="btn gem" data-act="speedTrain">${ic('bolt', 15)} Terminar ya ${ic('credits', 14)}${creditsForMs(left)}</button></p>`;
}

function openArmyMenu() {
  openModal('Ejército', () => {
    if (!trainingSpeed()) return `<p class="empty">Necesitas un <b>Campo de entrenamiento</b> terminado para entrenar tropas.<br><br><button class="btn ok" data-act="openBuild">${ic('build', 16)} Ir a Construir</button></p>`;
    return `<div class="army-bar">${ic('army', 18)} Capacidad: <b>${armyHousing()}/${armyCapacity()}</b> · Nivel de tropas: <b>${bestLevelOf('training')}</b></div>
      <p class="hint">Soldado vence a Francotirador · Francotirador derriba Drones · Dron arrasa grupos de Soldados · el Tanque aplasta barreras.</p>
      ${Object.keys(TROOPS).map(troopCard).join('')}
      <h3>Cola de entrenamiento</h3>${queueHtml()}`;
  }, 'army');
}

// ================= ATACAR =================

function lootHtml(loot) {
  return Object.entries(loot).map(([r, v]) => `${ic(RES_ICON[r], 14)}${fmt(v)}`).join(' ');
}

function enemyRoster(e) {
  const types = [...new Set(e.waves.flatMap((w) => w.units))];
  return types.map((t) => `<img class="mini" src="${unitPortrait(t)}" title="${ENEMIES[t].name}" alt="">`).join('');
}

function enemyCard(e, i, act = 'attack') {
  const diff = ['Normal', 'Difícil', 'Muy difícil'][i] || '';
  const nT = e.buildings.filter((b) => b.type === 'turret').length;
  return `<div class="enemy-card d${i}">
    <div><b>${e.name}</b> <small>Nivel ${e.level}${diff ? ' · ' + diff : ''}</small>
    <small>${nT} torretas · ${e.waves.length} oleadas ${enemyRoster(e)}</small>
    <small>Botín: ${lootHtml(e.loot)} · ${ic('trophy', 14)} ${e.trophies}</small></div>
    <button class="btn ok" data-act="${act}" data-i="${i}" ${armyCount() ? '' : 'disabled'}>${ic('attack', 16)} Atacar</button>
  </div>`;
}

function campaignHtml() {
  const nodes = CAMPAIGN.map((ch, i) => {
    const s = chapterStatus(i);
    const [x, y] = NODE_POS[i];
    return `<button class="node ${s} ${ch.boss ? 'boss' : ''}" style="left:${x * 100}%;top:${y * 100}%" data-act="chapter" data-i="${i}" ${s === 'locked' ? 'disabled' : ''} title="${ch.name}">${s === 'done' ? ic('check', 18) : s === 'locked' ? ic('lock', 16) : i + 1}</button>`;
  }).join('');
  const cur = state.campaignDone < CAMPAIGN.length ? state.campaignDone : null;
  return `<div class="camp-map"><img src="${campaignMapURL()}" alt="Mapa de campaña">${nodes}</div>
    ${cur !== null ? enemyCard(campaignEnemy(cur), 0, 'attackChapter').replace('Normal', `Capítulo ${cur + 1}`) : '<p class="empty">¡Campaña completada! El Titán Mecánico ha caído.</p>'}`;
}

function rankingHtml() {
  return `<table class="rank"><tr><th>#</th><th>Comandante</th><th>Nv</th><th>${ic('trophy', 14)}</th></tr>
    ${rankingList().map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}</td><td>${r.name}</td><td>${r.level}</td><td>${r.trophies}</td></tr>`).join('')}
  </table><p class="hint">Ranking local simulado. Gana medallas atacando y defendiendo.</p>`;
}

function openAttackMenu() {
  openModal('Atacar', () => {
    const tab = (id, name) => `<button class="${session.attackTab === id ? 'sel' : ''}" data-act="attackTab" data-tab="${id}">${name}</button>`;
    const tabs = `<div class="tabs">${tab('campaign', 'Campaña')}${tab('rivals', 'Campamentos')}${tab('rank', 'Ranking')}</div>`;
    const warn = armyCount() ? `Tropas listas: ${Object.entries(state.army).filter(([, n]) => n).map(([t, n]) => `<img class="mini" src="${unitPortrait(t)}" alt="">${n}`).join(' ')}`
      : 'No tienes tropas. Entrena algunas en <b>Ejército</b>.';
    if (session.attackTab === 'rank') return tabs + rankingHtml();
    if (session.attackTab === 'campaign') return `${tabs}<p class="hint">${warn}</p>${campaignHtml()}`;
    const choices = enemyChoices();
    session.enemyChoices = choices;
    return `${tabs}<p class="hint">${warn}</p>${choices.map((e, i) => enemyCard(e, i)).join('')}
      <button class="btn" data-act="reroll">${ic('reset', 15)} Buscar otros campamentos</button>`;
  }, 'attack');
}

// ================= MISIONES =================

function openMissionsMenu() {
  openModal('Misiones', () => MISSIONS.map((m) => {
    const s = missionStatus(m);
    const btn = s.claimed ? `<span class="done">${ic('check', 16)} Cobrada</span>`
      : `<button class="btn ${s.done ? 'ok' : 'off'}" data-act="claim" data-id="${m.id}" ${s.done ? '' : 'disabled'}>${ic('credits', 15)} ${m.credits}</button>`;
    return `<div class="mission ${s.claimed ? 'claimed' : ''}"><div><b>${m.name}</b><small>${m.desc}</small>
      <div class="prog"><i style="width:${(s.value / s.target) * 100}%"></i><span>${fmt(s.value)}/${fmt(s.target)}</span></div></div>${btn}</div>`;
  }).join(''), 'missions');
}

// ================= AJUSTES =================

function openSettingsMenu() {
  openModal('Ajustes', () => `
    <div class="setting"><span>${ic('sound', 18)} Sonido</span><button class="btn" data-act="toggleSound">${state.settings.sound ? 'Activado' : 'Desactivado'}</button></div>
    <div class="setting"><span>${ic('save', 18)} Exportar partida (JSON)</span><button class="btn" data-act="exportSave">Descargar</button></div>
    <div class="setting"><span>${ic('load', 18)} Importar partida</span><button class="btn" data-act="importSave">Elegir archivo</button></div>
    <div class="setting"><span>${ic('missions', 18)} Tutorial</span><button class="btn" data-act="restartTutorial">Repetir</button></div>
    <div class="setting"><span>${ic('reset', 18)} Reiniciar partida</span><button class="btn danger" data-act="resetGame">Reiniciar</button></div>
    <p class="hint">La partida se guarda sola cada 10 s y al cerrar la pestaña. Las partidas de la versión anterior se convierten solas al nuevo formato. Juego original (MIT): todo el arte y el sonido se generan por código.</p>`, 'settings');
}

// ================= INFO, PARCELAS Y REPORTES =================

function openInfo(b) {
  const d = BUILDINGS[b.type];
  const rows = [1, 2, 3, 4, 5].map((l) => `<tr class="${l === b.level ? 'me' : ''}"><td>${l}</td><td>${costIcons(scaledCost(b.type, l))}</td>
      <td>${fmtTime(buildTimeMs(b.type, l) / 1000)}</td><td>${fmt(buildingHp(b.type, l))}</td><td>${d.produces ? fmt(productionPerHour(b.type, l)) + '/h' : ''}</td></tr>`).join('');
  openModal(d.name, () => `<div class="info-head"><img src="${buildingPortrait(b.type, Math.max(1, b.level))}" alt=""><p>${d.desc}</p></div>
    ${d.decor ? '' : `<table class="rank"><tr><th>Nv</th><th>Coste</th><th>Tiempo</th><th>Vida</th><th>${d.produces ? 'Prod.' : ''}</th></tr>${rows}</table>`}`, 'info');
}

/** Ventana para despejar una parcela bloqueada. */
function openParcel(i) {
  openModal('Zona bloqueada', () => parcelUnlockable(i)
    ? `<p>Esta parcela está llena de chatarra de la invasión y matorrales. Los ingenieros pueden despejarla.</p>
       <p>Coste: ${costHtml(nextParcelCost())}</p><button class="btn ok" data-act="unlockParcel" data-i="${i}">${ic('build', 16)} Despejar zona</button>`
    : '<p>Primero despeja una parcela vecina para llegar hasta aquí.</p>', 'lock');
}

function openBattleResult(r, enemyName) {
  openModal(r.win ? '¡Victoria!' : 'Retirada', () => `
    <div class="result"><div class="big-stars">${starsHtml(r.stars)}</div>
    <p><b>${enemyName}</b> — destrucción ${r.pct}%</p>
    <p>Botín: ${lootHtml(r.loot)}</p>
    <p>${ic('xp', 16)} +${r.xp} XP · ${ic('trophy', 16)} ${r.trophies >= 0 ? '+' : ''}${r.trophies}${r.credits ? ` · ${ic('credits', 16)} +${r.credits}` : ''}</p>
    ${r.chapterDone ? '<p class="good">¡Capítulo de campaña completado!</p>' : ''}
    <button class="btn ok" data-act="leaveBattle">Volver a la base</button></div>`, r.win ? 'trophy' : 'siren');
}

function openRaidReport(reports) {
  openModal('Ataques recibidos', () => '<p class="hint">Mientras estabas fuera…</p>' + reports.map((r) => `
    <div class="mission"><div><b>${r.name}</b><small>${r.repelled ? '¡Tus defensas la rechazaron!' : `Se llevaron ${lootHtml(r.lost)}`}</small></div>
      <span>${ic('trophy', 15)} ${r.trophies >= 0 ? '+' : ''}${r.trophies}</span></div>`).join('') +
    '<p class="hint">Construye Torretas, Barreras y un Radar para defenderte mejor.</p>', 'siren');
}

void RESOURCES;

return { openBuildMenu, openArmyMenu, openAttackMenu, openMissionsMenu, openSettingsMenu, openInfo, openParcel, openBattleResult, openRaidReport };
})();

// ===== main.js =====
__mods["main.js"] = (function () {
// main.js — Arranque con pantalla de carga, bucle del juego, control de la entrada y acciones de los botones.
const { CONFIG, BUILDINGS, CAMPAIGN, LOADING_TIPS } = __mods["data.js"];
const { state, session, newGame, loadGame, saveGame, exportSave, importSave, wipeSave, armyCount, hqLevel, parcelIndex } = __mods["state.js"];
const { camera, resizeView, centerOn, screenToGrid, gridToScreen, centerTile, defaultZoom, clampCamera, settleCamera } = __mods["render/isometric.js"];
const { canPlace, findFreeSpot, lockedParcelAt, unlockParcel, parcelOrigin } = __mods["map.js"];
const { drawScene, pickBuilding } = __mods["render/scene.js"];
const { getBuildingSprite } = __mods["render/buildingsArt.js"];
const { initInput } = __mods["input.js"];
const { tickEconomy, collect, readyToCollect, getBuilding, placeNew, checkBuild, startUpgrade, speedUp, sellBuilding, moveBuilding, trainTroop, speedUpTraining, cancelTraining } = __mods["buildings.js"];
const { battle } = __mods["combat-ai.js"];
const { startBattle, updateBattle, deployAt, endBattle, exitBattle, callAirstrike } = __mods["combat.js"];
const { drawPods } = __mods["waves.js"];
const { simulateRaids, rerollEnemies, campaignEnemy } = __mods["enemy.js"];
const { checkTutorial, skipTutorial, restartTutorial, claimMission } = __mods["missions.js"];
const { playDialogue, nextDialogue, chapterStatus } = __mods["campaign.js"];
const { generateTerrain } = __mods["world/terrain.js"];
const { computeRoads, renderRoads } = __mods["world/paths.js"];
const { ambient, initAmbient, refreshAmbient, updateAmbient, drawHelicopter } = __mods["world/ambient.js"];
const { updateParticles, burstParticles, spawnParticle } = __mods["fx/particles.js"];
const { sfx, unlockAudio, setSoundEnabled } = __mods["audio.js"];
const { registerActions, initHud, updateHud, toast, flyResource, showBanner, refreshModal, closeModal, modalOpen, renderSelPanel, renderPlaceBar, renderTutorial, renderBattleHud, updateBattleHudLive, updateTimers } = __mods["ui.js"];
const { openBuildMenu, openArmyMenu, openAttackMenu, openMissionsMenu, openSettingsMenu, openInfo, openBattleResult, openRaidReport, openParcel } = __mods["menus.js"];
const { on, qs, clamp, updateTweens, fmtTime } = __mods["utils.js"];

const canvas = qs('#game');
const ctx = canvas.getContext('2d');
let homeCamera = null, resetting = false, lastDeployError = 0;
let homeTerrain = null, battleTerrain = null, roadLayer = null, roadGrid = null, roadsDirty = true;

// ================= COLOCAR / MOVER =================

function setGhost(x, y) {
  const g = session.ghost, s = BUILDINGS[g.type].size;
  g.x = clamp(x, 0, CONFIG.gridSize - s);
  g.y = clamp(y, 0, CONFIG.gridSize - s);
  g.valid = canPlace(state.buildings, g.type, g.x, g.y, g.moveId ?? null, true) && (session.mode === 'move' || !checkBuild(g.type));
  renderPlaceBar();
}

function ghostTileAt(sx, sy) {
  const g = screenToGrid(sx, sy), s = BUILDINGS[session.ghost.type].size;
  return { x: Math.floor(g.x) - Math.floor((s - 1) / 2), y: Math.floor(g.y) - Math.floor((s - 1) / 2) };
}

function beginPlace(type) {
  const err = checkBuild(type);
  if (err) return toast(err, 'error');
  closeModal(); select(null);
  session.mode = 'place';
  const c = centerTile();
  const spot = findFreeSpot(state.buildings, type, c.x, c.y, true) || c;
  session.ghost = { type, x: spot.x, y: spot.y };
  setGhost(spot.x, spot.y);
}

function beginMove(b) {
  session.mode = 'move';
  session.ghost = { type: b.type, x: b.x, y: b.y, moveId: b.id, level: b.level };
  setGhost(b.x, b.y);
  renderSelPanel();
}

function confirmPlace() {
  const g = session.ghost;
  if (!g) return;
  const s = BUILDINGS[g.type].size;
  if (session.mode === 'move') {
    const err = moveBuilding(getBuilding(g.moveId), g.x, g.y);
    if (err) return toast(err, 'error');
    sfx('build'); burstParticles('dust', g.x + s / 2, g.y + s / 2, 10, { spread: s });
    return cancelPlace();
  }
  const err = placeNew(g.type, g.x, g.y);
  if (err) return toast(err, 'error');
  sfx('build'); burstParticles('dust', g.x + s / 2, g.y + s / 2, 12, { spread: s });
  if (BUILDINGS[g.type].repeat && !checkBuild(g.type)) {
    const next = findFreeSpot(state.buildings, g.type, g.x + 1, g.y, true);
    if (next) return setGhost(next.x, next.y);
  }
  cancelPlace();
}

function cancelPlace() {
  session.mode = 'home'; session.ghost = null;
  renderPlaceBar(); renderSelPanel();
}

function select(id) {
  session.selectedId = id;
  renderSelPanel();
}

// ================= ENTRADA =================

function onTap(sx, sy) {
  if (battle.active) {
    const g = screenToGrid(sx, sy);
    if (session.airstrikeArmed) {
      const err = callAirstrike(g.x, g.y);
      session.airstrikeArmed = false;
      if (err) toast(err, 'error');
      return renderBattleHud();
    }
    const err = deployAt(g.x, g.y);
    if (err && performance.now() - lastDeployError > 1200) { toast(err, 'error'); lastDeployError = performance.now(); }
    return;
  }
  if (session.ghost) {
    const t = ghostTileAt(sx, sy), g = session.ghost;
    if (t.x === g.x && t.y === g.y && g.valid) confirmPlace(); else setGhost(t.x, t.y);
    return;
  }
  const b = pickBuilding(state.buildings, sx, sy);
  if (b && readyToCollect(b) && collect(b) > 0) return;
  if (b) return select(b.id);
  const g = screenToGrid(sx, sy), p = lockedParcelAt(g.x, g.y);
  if (p >= 0) { select(null); return openParcel(p); }
  select(null);
}

function onDragStart(sx, sy) {
  if (battle.active) return false;
  if (session.ghost) {
    const t = ghostTileAt(sx, sy), g = session.ghost, s = BUILDINGS[g.type].size;
    return Math.abs(t.x - g.x) <= s && Math.abs(t.y - g.y) <= s;
  }
  const b = pickBuilding(state.buildings, sx, sy);
  if (b && b.id === session.selectedId) { beginMove(b); return true; }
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
  closeModal(); select(null);
  homeCamera = { ...camera };
  battleTerrain = generateTerrain(enemy.seed, 'enemy');
  startBattle(enemy);
  camera.zoom = defaultZoom();
  centerOn(14.5, 15.5);
  renderBattleHud(); renderTutorial();
  toast('Elige tropa abajo y toca fuera de la zona roja para desplegar', 'good', 'attack');
}

function beginChapter(i) {
  if (!armyCount()) return toast('Entrena tropas antes de atacar', 'error');
  closeModal();
  playDialogue(CAMPAIGN[i].intro, () => beginBattle(campaignEnemy(i)));
}

function leaveBattle() {
  closeModal();
  exitBattle();
  battleTerrain = null;
  session.airstrikeArmed = false;
  if (homeCamera) Object.assign(camera, homeCamera);
  renderBattleHud(); renderTutorial();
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
  toast('Partida exportada', 'good', 'save');
}

function pickImport() {
  const input = qs('#importFile');
  input.value = '';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try { importSave(await file.text()); resetting = true; location.reload(); } catch (e) { toast(e.message || 'Archivo no válido', 'error'); }
  };
  input.click();
}

function resetGame() {
  if (!confirm('¿Seguro que quieres reiniciar? Se perderá TODO tu progreso.')) return;
  if (!confirm('Última confirmación: ¿borrar la partida y empezar de cero?')) return;
  resetting = true; wipeSave(); location.reload();
}

// ================= ACCIONES =================
const current = () => getBuilding(session.selectedId);
const report = (err) => err && toast(err, 'error');

registerActions({
  closeModal: () => (battle.active && battle.ended ? leaveBattle() : closeModal()),
  openBuild: openBuildMenu, openArmy: openArmyMenu, openAttack: openAttackMenu, openMissions: openMissionsMenu, openSettings: openSettingsMenu,
  pickBuild: (d) => beginPlace(d.type),
  confirmPlace, cancelPlace,
  deselect: () => select(null),
  upgrade: () => { const err = startUpgrade(current()); if (!err) sfx('build'); report(err); renderSelPanel(); },
  speedUp: () => { report(speedUp(current())); renderSelPanel(); },
  move: () => beginMove(current()),
  info: () => openInfo(current()),
  sell: () => { const b = current(); if (b && confirm(`¿Vender ${BUILDINGS[b.type].name}? Recuperas el 50 % del coste.`)) { report(sellBuilding(b)); sfx('coin'); renderSelPanel(); } },
  train: (d) => { const err = trainTroop(d.type); if (!err) sfx('train'); report(err); refreshModal(); },
  cancelTrain: (d) => { cancelTraining(+d.i); refreshModal(); },
  speedTrain: () => { report(speedUpTraining()); refreshModal(); },
  attackTab: (d) => { session.attackTab = d.tab; refreshModal(); },
  attack: (d) => beginBattle(session.enemyChoices[+d.i]),
  attackChapter: () => beginChapter(state.campaignDone),
  chapter: (d) => { if (chapterStatus(+d.i) === 'open') beginChapter(+d.i); else toast(`Capítulo ${+d.i + 1}: ${CAMPAIGN[+d.i].name} (completado)`, 'info'); },
  reroll: () => { rerollEnemies(); refreshModal(); },
  claim: (d) => { if (claimMission(d.id)) { sfx('coin'); toast('¡Recompensa cobrada!', 'good', 'credits'); refreshModal(); } },
  unlockParcel: (d) => { const err = unlockParcel(+d.i); report(err); if (!err) closeModal(); },
  toggleSound: () => { state.settings.sound = !state.settings.sound; setSoundEnabled(state.settings.sound); refreshModal(); },
  exportSave: downloadSave, importSave: pickImport, resetGame,
  restartTutorial: () => { restartTutorial(); closeModal(); },
  skipTutorial,
  dialogNext: nextDialogue,
  selectTroop: (d) => { battle.selected = d.type; session.airstrikeArmed = false; renderBattleHud(); },
  armAirstrike: () => { session.airstrikeArmed = !session.airstrikeArmed; if (session.airstrikeArmed) toast('Toca el mapa para marcar el bombardeo', 'info', 'airstrike'); renderBattleHud(); },
  endBattle: () => { if (confirm('¿Ordenar la retirada?')) endBattle(); },
  leaveBattle,
});

// ================= EVENTOS =================

on('collected', ({ b, res, amount }) => {
  const s = BUILDINGS[b.type].size, p = gridToScreen(b.x + s / 2, b.y + s / 2);
  flyResource(res, amount, p.x, p.y - 40);
  burstParticles('coin', b.x + s / 2, b.y + s / 2, 8, { z: 30, up: 120 });
  sfx('coin');
});
on('buildComplete', (b) => {
  const d = BUILDINGS[b.type], s = d.size;
  burstParticles('spark', b.x + s / 2, b.y + s / 2, 14, { z: 20, up: 120, spread: s });
  burstParticles('dust', b.x + s / 2, b.y + s / 2, 10, { spread: s });
  if (!d.decor && b.type !== 'barrier') { sfx('complete'); toast(`${d.name} nivel ${b.level} terminado`, 'good', 'check'); }
  renderSelPanel();
  if (modalOpen()) refreshModal();
});
on('buildings', () => { roadsDirty = true; refreshAmbient(state.buildings); });
on('parcelUnlocked', (i) => {
  const o = parcelOrigin(i);
  for (let k = 0; k < 6; k++) burstParticles('dust', o.x + Math.random() * 10, o.y + Math.random() * 10, 8, { spread: 2, up: 60 });
  sfx('collapse'); toast('Zona despejada', 'good', 'build');
});
on('levelup', (lvl) => { sfx('levelup'); showBanner(`<span>ASCENSO</span>Nivel ${lvl}<small>+3 créditos · nuevos edificios disponibles</small>`); });
on('toast', (msg) => toast(msg));
on('tutorial', renderTutorial);
on('trained', () => { if (modalOpen()) refreshModal(); });
on('battleHud', renderBattleHud);
on('waveIncoming', (w) => showBanner(w.boss ? '<span>ALERTA</span>¡Llega el Titán!' : `<span>ALERTA</span>Oleada ${w.index}`));
on('bossDown', () => showBanner('<span>VICTORIA</span>¡Titán derribado!'));
on('battleEnd', (r) => setTimeout(() => {
  const show = () => openBattleResult(r, battle.enemy.name);
  if (r.chapterDone) playDialogue(CAMPAIGN[r.chapter].outro, show); else show();
}, 1100));

// ================= BUCLE =================
let lastFrame = performance.now(), lastEco = Date.now(), uiTimer = 0, fpsAcc = 0, fpsFrames = 0, workMs = 0;
const showFps = /fps/.test(location.search);

function draw(dt) {
  if (battle.active) {
    drawScene(ctx, {
      terrain: battleTerrain, buildings: battle.buildings, units: battle.units, faction: 'enemy', battle: true, dt,
      noDeploy: battle.ended ? null : battle.noDeploy, projectiles: battle.projectiles, beams: battle.beams,
      extraSky: (c) => { drawPods(c); if (battle.strike) drawHelicopter(c, { x: battle.strike.hx, y: battle.strike.y, vx: 1 }, 90); },
    });
    return;
  }
  if (roadsDirty) { roadGrid = computeRoads(state.buildings); roadLayer = renderRoads(roadGrid, hqLevel() >= 3); roadsDirty = false; }
  const hideId = session.ghost?.moveId;
  drawScene(ctx, {
    terrain: homeTerrain, roads: roadLayer, dt,
    buildings: hideId ? state.buildings.filter((b) => b.id !== hideId) : state.buildings,
    units: ambient.soldiers, ghost: session.ghost, selectedId: session.selectedId,
  });
}

function frame(t) {
  const t0 = performance.now();
  const dt = Math.min(100, t - lastFrame) / 1000;
  lastFrame = t;
  const now = Date.now();
  tickEconomy(Math.min(now - lastEco, CONFIG.offlineMaxHours * 3600000));
  lastEco = now;
  updateTweens(dt * 1000);
  settleCamera(dt);
  let fxDt = dt;
  if (battle.active) fxDt = updateBattle(dt);
  else updateAmbient(dt, roadGrid, (x, y) => state.parcels[parcelIndex(x, y)]);
  updateParticles(fxDt);
  draw(fxDt);
  uiTimer += dt;
  if (uiTimer > 0.25) { uiTimer = 0; updateHud(); updateTimers(); updateBattleHudLive(); checkTutorial(); }
  if (showFps) {
    workMs += performance.now() - t0; fpsAcc += dt; fpsFrames++;
    if (fpsAcc > 0.5) {
      const ms = workMs / fpsFrames;
      qs('#fps').textContent = `${Math.round(fpsFrames / fpsAcc)} FPS · ${ms.toFixed(1)} ms/frame (≈${Math.min(999, Math.round(1000 / ms))} FPS posibles)`;
      window.fvPerf = { fps: fpsFrames / fpsAcc, ms };
      fpsAcc = 0; fpsFrames = 0; workMs = 0;
    }
  }
  requestAnimationFrame(frame);
}

function safeSave() { if (!resetting) saveGame(); }

// ================= ARRANQUE (con pantalla de carga) =================

/** Espera al siguiente frame (con respaldo por si la pestaña está en segundo plano y rAF no se dispara). */
const nextFrame = () => new Promise((r) => { requestAnimationFrame(() => r()); setTimeout(r, 80); });

async function loadingStep(pct, text) {
  qs('#loadBar').style.width = pct + '%';
  if (text) qs('#loadText').textContent = text;
  await nextFrame();
}

async function boot() {
  qs('#loadTip').textContent = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
  await loadingStep(5, 'Leyendo órdenes del Alto Mando…');
  const elapsed = loadGame();
  if (elapsed === null) newGame();
  else tickEconomy(Math.min(elapsed, CONFIG.offlineMaxHours * 3600000));
  setSoundEnabled(state.settings.sound);
  await loadingStep(20, 'Cartografiando el valle…');
  homeTerrain = generateTerrain(state.mapSeed, 'ally');
  await loadingStep(55, 'Levantando edificios…');
  const kinds = new Set(state.buildings.map((b) => `${b.type}|${Math.max(1, b.level)}`));
  for (const k of kinds) { const [type, lvl] = k.split('|'); getBuildingSprite(type, +lvl); }
  await loadingStep(80, 'Despertando a la tropa…');
  resizeView(canvas);
  camera.zoom = defaultZoom();
  centerOn(15.5, 15.5);
  initHud(); updateHud(); renderTutorial();
  initAmbient(5); refreshAmbient(state.buildings);
  initInput(canvas, { onTap, onDragStart, onDrag, onFirstInput: unlockAudio });
  window.addEventListener('resize', () => { resizeView(canvas); clampCamera(); });
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  setInterval(safeSave, CONFIG.saveIntervalMs);
  window.addEventListener('beforeunload', safeSave);
  window.addEventListener('pagehide', safeSave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) safeSave(); });
  qs('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !battle.active) closeModal(); });
  if (showFps) qs('#fps').classList.remove('hidden');
  await loadingStep(100, '¡Listo, Comandante!');
  qs('#loading').classList.add('done');
  setTimeout(() => qs('#loading')?.remove(), 600);
  if (elapsed !== null) {
    const raids = simulateRaids(elapsed);
    if (raids.length) openRaidReport(raids);
    else if (elapsed > 60000) toast(`¡Bienvenido de vuelta! La base produjo durante ${fmtTime(Math.min(elapsed / 1000, CONFIG.offlineMaxHours * 3600))}`, 'good');
  }
  saveGame();
  requestAnimationFrame(frame);
}

/** Prueba de rendimiento (solo con ?fps): ataque con ~150 edificios y 40 unidades. */
if (showFps) {
  window.fvStress = async () => {
    const { generateEnemy } = await import('./enemy.js');
    const { spawnUnit } = await import('./combat-ai.js');
    const e = generateEnemy(14, 999);
    const ex = [...e.buildings];
    for (let x = 0; x < CONFIG.gridSize && e.buildings.length < 150; x += 1) for (let y = 0; y < CONFIG.gridSize && e.buildings.length < 150; y += 2) {
      if (canPlace(e.buildings, 'barrier', x, y)) e.buildings.push({ id: 500 + x * 40 + y, type: 'barrier', x, y, level: 2, hp: 600, maxHp: 600, alive: true });
    }
    state.army = { soldier: 30, sniper: 10, tank: 4, drone: 4 };
    beginBattle(e);
    for (let i = 0; i < 20; i++) spawnUnit(['soldier', 'sniper', 'tank', 'drone'][i % 4], 'att', 1 + (i % 10) * 0.5, 1 + Math.floor(i / 10));
    for (let i = 0; i < 20; i++) spawnUnit(['brutus', 'chispa', 'lanzarrocas', 'zangano', 'elite'][i % 5], 'def', 20 + (i % 5) * 0.6, 20 + Math.floor(i / 5) * 0.6, 3);
    camera.zoom = 0.55; centerOn(15, 15);
    return { buildings: e.buildings.length, units: battle.units.length, base: ex.length };
  };
}

boot();

void spawnParticle; void openAttackMenu;

return {  };
})();
})();

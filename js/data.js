// data.js — TODOS los nombres y números del juego. Ajusta aquí el balance sin tocar la lógica.
// Ambientación: base militar contra una invasión de monstruos mutantes, ciborgs y robots (sin magia).
// Las fórmulas están explicadas en docs/DISEÑO.md.

export const CONFIG = {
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
export const SCALE = {
  cost: 1.6, production: 1.4, hp: 1.35, damage: 1.25, troopHp: 1.2,
  time: 2.2, capacity: 1.5, army: 1.3, xp: 1.45,
};

export const RESOURCES = {
  money: { name: 'Dinero', color: '#5fbf4a' },
  rations: { name: 'Raciones', color: '#e8913a' },
  metal: { name: 'Metal', color: '#9fb4c2' },
  credits: { name: 'Créditos', color: '#38c4f0' },
};

export const BUILD_CATEGORIES = [
  { id: 'base', name: 'Mando' },
  { id: 'recursos', name: 'Recursos' },
  { id: 'ejercito', name: 'Ejército' },
  { id: 'defensa', name: 'Defensa' },
  { id: 'apoyo', name: 'Apoyo' },
  { id: 'decor', name: 'Decoración' },
];

/** Edificios. maxCount[i] = cuántos se pueden tener con Cuartel General nivel i+1. height = altura en px. */
export const BUILDINGS = {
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
export const TURRET_WEAPONS = {
  mg: { name: 'Ametralladora', damage: 9, fireRate: 3, range: 6, splash: 0 },
  missile: { name: 'Lanzamisiles', damage: 40, fireRate: 0.6, range: 7, splash: 1.1 },
  laser: { name: 'Láser', damage: 30, fireRate: 1.5, range: 7.5, splash: 0 },
};

/**
 * Tropas propias. bonus = multiplicador de daño contra un tipo, 'barrier' o 'building'.
 * Piedra-papel-tijera: Soldado > Francotirador > Dron > Soldado; el Tanque abre camino.
 */
export const TROOPS = {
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
export const ENEMIES = {
  brutus: { name: 'Brutus', body: 'organic', hp: 520, damage: 30, range: 0.9, speed: 0.75, attackRate: 0.7, size: 1.5, target: 'heaviest', minLevel: 2, desc: 'Mutante enorme con placas y colmillos. Carga contra lo más pesado.' },
  chispa: { name: 'Chispa', body: 'cyborg', hp: 60, damage: 9, range: 0.8, speed: 2.4, attackRate: 2, size: 0.7, target: 'fragile', minLevel: 1, desc: 'Ciborg diminuto con ojo láser. Rápido y frágil, busca a los frágiles.' },
  lanzarrocas: { name: 'Lanzarrocas', body: 'robot', hp: 160, damage: 22, range: 4, speed: 0.9, attackRate: 0.6, size: 1.1, projectile: 'plasma', target: 'nearest', minLevel: 1, desc: 'Robot con cañón de plasma en el hombro.' },
  zangano: { name: 'Zángano', body: 'robot', hp: 90, damage: 12, range: 2.5, speed: 1.8, attackRate: 1, size: 0.9, air: true, projectile: 'bullet', target: 'air', minLevel: 3, desc: 'Dron insecto volador. Ignora barreras y caza a tus drones.' },
  elite: { name: 'Ciborg Élite', body: 'cyborg', hp: 220, damage: 26, range: 3.2, speed: 1, attackRate: 0.5, size: 1.1, splash: 1.2, projectile: 'grenade', target: 'cluster', minLevel: 4, desc: 'Mitad carne, mitad metal. Lanza granadas a los grupos.' },
  titan: { name: 'Titán Mecánico', body: 'robot', hp: 6000, damage: 60, range: 3.5, speed: 0.45, attackRate: 0.5, size: 3, splash: 1.6, projectile: 'plasma', target: 'strongest', boss: true, minLevel: 99, desc: 'Jefe final. Robot gigante con barra de vida propia.' },
};

/** Personajes de los diálogos (retratos dibujados por código en render/icons.js). */
export const CHARACTERS = {
  brava: { name: 'Coronela Brava', side: 'left' },
  patata: { name: 'Cabo Patata', side: 'right' },
  titan: { name: 'Titán Mecánico (radio)', side: 'right' },
};

/** Campaña PvE: campamentos invasores con historia. */
export const CAMPAIGN = [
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
export const MISSIONS = [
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
export const TUTORIAL_STEPS = [
  { title: '¡Bienvenido, Comandante!', text: 'La tropa tiene hambre. Pulsa <b>Construir</b> y coloca un <b>Cultivo hidropónico</b>.', stat: 'count:hydro', target: 1, highlight: 'btnBuild' },
  { title: 'Recoge recursos', text: 'Cuando un edificio muestra una burbuja, tócalo para recoger. ¡Prueba con el Centro de suministros!', stat: 'collects', target: 1, highlight: null },
  { title: 'Prepara un ejército', text: 'Construye un <b>Campo de entrenamiento</b> (tócalo para acelerarlo con créditos).', stat: 'count:training', target: 1, highlight: 'btnBuild' },
  { title: 'Entrena tropas', text: 'Abre <b>Ejército</b> y entrena al menos <b>3 Soldados</b>.', stat: 'trained', target: 3, highlight: 'btnArmy' },
  { title: '¡Contraataque!', text: 'Pulsa <b>Atacar</b>, elige el primer capítulo de la campaña y toca el mapa para desplegar.', stat: 'attacks', target: 1, highlight: 'btnAttack' },
];

/** Consejos con humor para la pantalla de carga. */
export const LOADING_TIPS = [
  'Los Tanques aplastan barreras. Los Soldados las rodean quejándose.',
  'Un Brutus pesa tres toneladas. Dos y media son mal humor.',
  'Los Zánganos ignoran las barreras, pero no a los Francotiradores.',
  'Recoge recursos a menudo: los silos no se vacían solos.',
  'El Cabo Patata asegura que el Radar capta la radio deportiva.',
  'De noche se encienden las luces de la base. Los mosquitos lo agradecen.',
];

/** Nombres inventados para el ranking y los atacantes simulados. */
export const FAKE_NAMES = [
  'Sargento Pimentón', 'Mayor Rábano', 'Capitán Bigotes', 'Teniente Nube', 'General Quesote',
  'Cabo Ciruela', 'Coronel Calcetín', 'Brigadier Turrón', 'Comandante Pepinillo', 'Soldado Tostada',
  'Almirante Brújula', 'Teniente Mostaza', 'Capitana Bellota', 'Sargento Grillo', 'Mayor Tormenta',
];

export const ENEMY_PREFIX = ['Campamento', 'Puesto', 'Colmena', 'Nido', 'Fortín', 'Base'];
export const ENEMY_SUFFIX = [
  'Tornillo Oxidado', 'Baba Verde', 'Chatarra Feroz', 'Antena Torcida', 'Colmillo Sucio',
  'Ojo Rojo', 'Tuerca Loca', 'Mutante Gruñón', 'Cráter Humeante', 'Pistón Roto',
];

// ================= FÓRMULAS DE BALANCE =================

/** Coste para llevar un edificio al nivel indicado: base × 1.6^(nivel−1). */
export function scaledCost(type, level) {
  const out = {};
  for (const [r, v] of Object.entries(BUILDINGS[type].cost)) out[r] = Math.round(v * Math.pow(SCALE.cost, level - 1));
  return out;
}

/** Producción por hora base (sin bonos): base × 1.4^(nivel−1). */
export const productionPerHour = (type, level) => Math.round(BUILDINGS[type].rate * Math.pow(SCALE.production, level - 1));

export const buildTimeMs = (type, level) => Math.round(BUILDINGS[type].time * 1000 * Math.pow(SCALE.time, level - 1));
export const buildingHp = (type, level) => Math.round(BUILDINGS[type].hp * Math.pow(SCALE.hp, level - 1));
export const buildingCapacity = (type, level) => Math.round(BUILDINGS[type].capacity * Math.pow(SCALE.capacity, level - 1));
export const trainingArmyCap = (level) => Math.round(BUILDINGS.training.armyCap * Math.pow(SCALE.army, level - 1));

/** Arma y estadísticas de una torreta a un nivel. */
export function turretStats(level) {
  const kind = BUILDINGS.turret.weaponByLevel[Math.min(level, 5) - 1];
  const w = TURRET_WEAPONS[kind];
  return { kind, ...w, damage: w.damage * Math.pow(SCALE.damage, level - 1) };
}

/** Estadísticas de una tropa propia o invasora a un nivel. */
export function troopStats(type, level, dmgBonus = 0) {
  const t = TROOPS[type] || ENEMIES[type];
  return {
    ...t, type,
    hp: Math.round(t.hp * Math.pow(SCALE.troopHp, level - 1)),
    damage: t.damage * Math.pow(SCALE.damage, level - 1) * (1 + dmgBonus),
  };
}

export const xpForLevel = (n) => Math.round(100 * Math.pow(SCALE.xp, n - 1));
export const creditsForMs = (ms) => (ms <= 0 ? 0 : Math.max(1, Math.ceil((ms / 60000) * CONFIG.creditsPerMinute)));
export const maxCountFor = (type, hqLvl) => BUILDINGS[type].maxCount[Math.min(hqLvl, 5) - 1];

/** Coste de despejar la siguiente parcela. */
export function parcelCost(unlockedCount) {
  const k = Math.pow(CONFIG.parcelCostScale, Math.max(0, unlockedCount - CONFIG.parcelsStart.length));
  const out = {};
  for (const [r, v] of Object.entries(CONFIG.parcelCost)) out[r] = Math.round(v * k);
  return out;
}

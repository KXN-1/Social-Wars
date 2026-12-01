# Documento de diseño — Fortaleza Viva (v2)

Ambientación: **militar y de ciencia ficción, con humor y sin magia**. Una invasión mixta de monstruos mutantes,
ciborgs y robots cae del cielo; el jugador comanda una base militar que se reconstruye y contraataca.

Todos los nombres y números viven en **`js/data.js`** (`CONFIG`, `SCALE`, `BUILDINGS`, `TURRET_WEAPONS`, `TROOPS`,
`ENEMIES`, `CAMPAIGN`, `MISSIONS`, `TUTORIAL_STEPS`).

---

## 1. Estilo visual

El arte se dibuja **por código** (Canvas 2D). No hay imágenes externas ni emojis.

| Regla | Dónde se aplica |
|---|---|
| Cartoon colorido con **contorno oscuro de 2,5 px** (`OUTLINE_W`) | `render/palette.js` |
| **Paleta limitada de 24 colores** (`PAL`); las variantes claras y oscuras se derivan con `shade()` | `render/palette.js` |
| Luz siempre desde **arriba a la izquierda**: techo claro, pared izquierda clara y pared derecha oscura (`faceColors`) | `render/shapes.js` |
| **Sombra proyectada suave** bajo cada edificio, unidad, árbol y helicóptero | `textures.softShadow`, `unitsArt` |
| Texturas procedurales: concreto salpicado, chapa con remaches, camuflaje y madera | `shapes.texture` |
| Terreno con **value noise + fbm** y decoración fija por semilla | `render/textures.js`, `world/terrain.js` |
| Facción del jugador: concreto, oliva y azul. Invasores: metal oscuro, granate y cristales morados | `FACTIONS` en `palette.js` |

### Edificios por nivel
Cada edificio tiene su forma propia en `render/buildingsArt.js` (`ART.<tipo>`). Además, todos suman detalles al
subir de nivel:

- **Nivel 1**: prefabricado y liso.
- **Nivel 2**: sacos de arena delanteros y antena con luz.
- **Nivel 3**: blindaje metálico, más ventanas y luces.
- **Nivel 4**: paneles solares y bandera.
- **Nivel 5**: baliza dorada y módulos extra (la "fortaleza tecnológica").

La altura crece un 12 % por nivel.

### Rendimiento
- Cada combinación tipo/nivel/facción se dibuja **una vez** en un `OffscreenCanvas` (`cachedSprite`) y luego solo
  se copia con `drawImage`. El terreno completo y la capa de caminos también son imágenes cacheadas.
- Las partes animadas (cabezas de torreta, radar, humo, unidades) son trazos vectoriales ligeros que se dibujan en
  cada frame.
- **Medición:** con 150 edificios, 40 unidades combatiendo y unas 100 partículas, el trabajo medio por frame es de
  unos **3,2 ms** (0,5 ms de simulación y 2,8 ms de dibujo) a 1246×622 px con DPR 1,25, frente al presupuesto de
  16,7 ms de 60 FPS. Se midió en un solo equipo con una prueba sintética (simulación y dibujo llamados 120 veces);
  el peor frame aislado llegó a 35 ms, probablemente al crear sprites nuevos o calcular varios A* a la vez.
  Con `?fps` el juego muestra los FPS y los ms por frame, y `window.fvStress()` monta esa misma prueba.

### Unidades animadas
`render/unitsArt.js` arma cada unidad por piezas (piernas, torso, cabeza, brazos, arma) y las anima:

| Estado | Cómo se ve |
|---|---|
| `spawn` | escala 0,55 → 1 con rebote y salto al salir de la cápsula |
| `idle` | respiración (balanceo leve) |
| `walk` | piernas alternas, cuerpo que sube y baja y orugas que giran |
| `attack` | anticipación (0,12 s hacia atrás), fogonazo y retroceso; el daño llega al terminar la anticipación |
| `hurt` | parpadeo blanco, empuje y número de daño flotante |
| `die` | orgánicos: se encogen y salpican baba. Robots y ciborgs: explotan con chispas, piezas y humo negro. Soldados: caen entre polvo |

La barra de vida solo aparece cuando la unidad está herida. El jefe tiene su propia barra en el HUD.

## 2. Mapa
- Cuadrícula jugable de **30×30** en el centro, rodeada de 9 casillas de terreno decorativo con mar y playa al
  suroeste, pista de aterrizaje y río al sureste, colinas con acantilados (3 alturas) y bosque al noroeste, y bosque
  con hangares y contenedores al noreste. En el borde hay niebla.
- **Parcelas**: la base se divide en 3×3 parcelas de 10×10. Se empieza con 2 abiertas (`CONFIG.parcelsStart`).
  Despejar la siguiente cuesta `400 dinero + 300 metal × 1,8^(despejadas − 2)` y tiene que tocar una abierta.
- **Caminos automáticos**: A\* de 4 direcciones desde la puerta de cada edificio hasta el Cuartel General
  (`world/paths.js`). Se recalculan al cambiar los edificios. Son de tierra y pasan a asfalto con el Cuartel General
  en nivel 3.
- La grilla solo se dibuja al colocar o mover edificios.
- **Día y noche**: ciclo de 10 minutos reales (`CONFIG.dayLengthMin`). De noche se oscurece la escena y se encienden
  las luces de las ventanas, antenas y balizas.

## 3. Fórmulas de escalado

Con `n` = nivel (1–5):

| Concepto | Fórmula |
|---|---|
| Coste para alcanzar el nivel n | `base × 1.6^(n−1)` |
| Producción por hora | `base × 1.4^(n−1) × (1 + bono de Generadores)` |
| Vida de edificios | `base × 1.35^(n−1)` |
| Daño de tropas, invasores y torretas | `base × 1.25^(n−1)` (tropas: `× (1 + bono de Laboratorio)`) |
| Vida de tropas e invasores | `base × 1.2^(n−1)` |
| Tiempo de obra | `base × 2.2^(n−1)` |
| Capacidad (Cuartel General y Silo) | `base × 1.5^(n−1)` |
| Plazas por Campo de entrenamiento | `15 × 1.3^(n−1)` |
| XP para subir del nivel L | `100 × 1.45^(L−1)` |
| Créditos para acelerar | `ceil(minutos restantes)` |

**Bonos de apoyo:**
- Generador: +5 % de producción por nivel (suma de todos, con un máximo de +50 %).
- Radar: +5 % de botín por nivel y +6 de defensa por nivel.
- Laboratorio: +4 % de daño de tus tropas por nivel del mejor Laboratorio.
- Helipuerto: 1 bombardeo por ataque (4 bombas de área 1,6).

## 4. Tropas e invasores

| Tropa | Vida | Daño | Alcance | Plazas | Requiere | Ventaja |
|---|---|---|---|---|---|---|
| Soldado | 110 | 12 | 2,2 | 1 | Campo 1 | ×1,6 vs Francotirador |
| Francotirador | 50 | 26 | 5 | 1 | Campo 2 | ×1,6 vs Dron y Zángano |
| Tanque | 650 | 34 (área 0,6) | 3 | 4 | Taller de robots | ×3 vs Barrera, prefiere torretas |
| Dron artillero (aéreo) | 80 | 24 (área 1,3) | 2,6 | 3 | Helipuerto | ×1,6 vs Soldado, ignora barreras |

| Invasor | Tipo | Rol | Prioridad de objetivo |
|---|---|---|---|
| Brutus | mutante | tanque cuerpo a cuerpo | carga contra lo más pesado (Tanques) |
| Chispa | ciborg | rápido y frágil | busca lo frágil (Francotiradores y Drones) |
| Lanzarrocas | robot | a distancia (plasma) | el más cercano |
| Zángano | robot volador | aéreo, ignora barreras | caza unidades aéreas |
| Ciborg Élite | ciborg | granadas de área | el grupo más numeroso |
| Titán Mecánico | robot ×3 | jefe final | el de más vida; barra propia |

> Adaptación: en esta versión los invasores **defienden** sus campamentos (caen como refuerzos mientras atacas).
> Por eso sus prioridades apuntan a tus tropas y no a tus edificios. Un modo de defensa en tu propia base queda en
> la hoja de ruta.

Las unidades cuerpo a cuerpo (alcance < 1,5) no pueden golpear a las aéreas.

## 5. Combate
- **Despliegue** fuera de la zona roja (1 casilla alrededor de cada estructura viva). La tropa baja desde el aire
  levantando polvo.
- **Movimiento**: A\* de 8 direcciones. Las estructuras bloquean y las barreras cuestan 6 (se pueden atravesar
  rompiéndolas). Se recalcula cada 1,5 s o cuando cae algo. Las unidades aéreas vuelan en línea recta. La separación
  entre unidades evita que se amontonen.
- **Oleadas**: `makeWaves` reparte `min(16, 2 + 1,3 × nivel)` invasores en grupos de 4, cada 16 s desde el primer
  despliegue (o a los 8 s si no despliegas). Cada cápsula cae en 1,1 s, deja un cráter y sacude la cámara.
- **Torretas**: ametralladora (3 disparos/s), lanzamisiles (área 1,1) y láser (instantáneo). Giran hacia su objetivo
  antes de disparar.
- **Derrumbe por etapas**: por debajo del 66 % de vida aparecen grietas y barra de vida, por debajo del 50 % humo
  y por debajo del 25 % fuego. Al caer, el sprite se hunde entre polvo y quedan escombros y un cráter.
- **Cámara**: sacudida en explosiones y aterrizajes, y cámara lenta (×0,3 durante 1,2 s) al destruir el Cuartel
  General enemigo.
- **Duración**: 3 min. **Estrellas**: 50 %, Cuartel General destruido y 100 % (más el jefe, si lo hay).
- **Botín** = `botín base × % × (1 + bono de Radar)`. **Trofeos** = `(8 + 2 × nivel) × estrellas / 3`, o −5 si pierdes.

## 6. Campaña
10 capítulos (`CAMPAIGN` en `data.js`) con nivel, semilla fija, diálogo de entrada y diálogo de salida. Se juegan
en orden; el capítulo 10 trae al Titán Mecánico. Los campamentos rivales usan la dificultad `state.campaign` (+0,
+1 y +2).

## 7. Guardado y migración
- Clave `fortalezaViva.save.v1` (se mantiene para encontrar las partidas antiguas). El campo `version` vale 2.
- `migrateV1` (en `state.js`) convierte los tipos de edificio (`townhall`→`hq`, `farm`→`hydro`, `mine`→`supply`,
  `sawmill`→`foundry`, `storage`→`depot`, `barracks`→`training`, `tower`→`turret`, `wall`→`barrier`;
  la decoración pasa a sacos, banderas y jeep), los recursos (`gold/food/wood/gems`→`money/rations/metal/credits`),
  las tropas y la cola (`warrior/archer/giant/mage`→`soldier/sniper/tank/drone`) y las estadísticas. Además abre
  las parcelas donde ya había edificios. Se aplica al cargar y al importar.
- `tools/fixtures/partida-v1.json` es una partida real de la v1 para probarla.

## 8. Cómo agregar un edificio nuevo
1. **Datos**: añade una entrada en `BUILDINGS` (`data.js`) con `name`, `category`, `size`, `height`, `cost`,
   `time`, `hp`, `xp`, `reqLevel`, `maxCount` (5 valores, uno por nivel de Cuartel General) y `desc`.
   Si produce algo, añade `produces` y `rate`; si da capacidad, `capacity`.
2. **Arte**: añade `ART.<tipo>(g, o)` en `render/buildingsArt.js`. Usa las primitivas de `render/shapes.js`
   (`box`, `cylinder`, `tentPrism`, `quonset`, `windowLeft`, `antennaMast`…), cuyas coordenadas son casillas locales
   (0…size) y la altura en píxeles. Registra luces nocturnas en `o.meta.lights` y chimeneas en `o.meta.smoke`
   (`{gx, gy, z}`). Llama a `levelDetails(g, o, alturaDelTecho)` para heredar los detalles por nivel.
3. **Efecto** (opcional): si da un bono, añade una función en `state.js` (como `lootBonus`) y úsala donde haga falta.

Aparece solo en el menú Construir (con retrato generado de su sprite), en los caminos automáticos y en el guardado.

## 9. Cómo agregar un enemigo nuevo
1. **Datos**: añade una entrada en `ENEMIES` (`data.js`): `name`, `body` (`organic`, `cyborg` o `robot`, que decide
   cómo muere), `hp`, `damage`, `range`, `speed`, `attackRate`, `size`, `minLevel` y `target`
   (`nearest`, `heaviest`, `fragile`, `air`, `cluster` o `strongest`). Opcionales: `air`, `splash`,
   `projectile` (`bullet`, `plasma`, `grenade`) y `boss`.
2. **Arte**: escribe una función `miEnemigo(ctx, u)` en `render/unitsArt.js` que dibuje con los pies en (0,0) usando
   `blob`, `rr`, `limb` y `attackPose(u)`, y regístrala en `RIGS`. Añade su escala en `SIZES` (y su altura en
   `AIR_Z` si vuela).
3. **Prioridad nueva** (opcional): añade la regla en `enemyPriority` (`combat-ai.js`).

A partir de `minLevel` aparece solo en las oleadas (`enemy.js → makeWaves`), y su retrato se genera solo.

## 10. Arquitectura
- `state` es el único objeto persistente; los módulos se comunican con `on`/`emit` (`utils.js`).
- Bucle (`main.js`): economía → tweens → cámara → combate o vida de la base → partículas → `drawScene` → HUD cada 0,25 s.
- `js/bundle.js` se genera con `tools/bundle.mjs`: envuelve cada módulo en su propia función, los ordena según sus
  `import` y solo se usa al abrir con doble clic.

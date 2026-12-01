# Fortaleza Viva

Juego de navegador de **construcción de base y estrategia militar** con humor caricaturesco. Una invasión de
monstruos mutantes, ciborgs y robots cae del cielo sobre la Tierra. Tú diriges una base militar: la reconstruyes,
produces dinero, raciones y metal, entrenas tropas y contraatacas los campamentos invasores en una campaña con historia.

Está hecho con HTML5, CSS y JavaScript puro: sin frameworks, sin dependencias y sin paso de compilación.

> Juego 100 % original. Todo el arte se dibuja por código con Canvas 2D (no hay imágenes externas ni emojis),
> los sonidos se sintetizan con Web Audio API y los nombres, personajes y textos son propios.

![Base militar de Fortaleza Viva](docs/captura.jpg)

| Antes (v1) | Después (v2) |
|---|---|
| ![Antes: base](docs/img/antes-base.jpg) | ![Después: base](docs/img/despues-base.jpg) |
| ![Antes: ataque](docs/img/antes-ataque.jpg) | ![Después: ataque](docs/img/despues-ataque.jpg) |

Más capturas en [`docs/img/`](docs/img/): la noche con las luces de la base, las parcelas bloqueadas, el mapa de
campaña, la galería de unidades y la vista móvil.

---

## Características

- **Base isométrica viva**: terreno por semilla con costa, río, pista de aterrizaje, colinas con acantilados,
  bosque, hangares y niebla. Caminos automáticos de cada edificio al Cuartel General (de tierra al principio y de
  asfalto desde el nivel 3), soldados que patrullan, helicópteros que pasan, nubes con sombra y ciclo de día y noche
  en el que se encienden las luces de la base.
- **18 edificios con arte propio por nivel**: del prefabricado (nivel 1) a la fortaleza tecnológica (nivel 5).
  Cuartel General, Cultivo hidropónico, Centro de suministros, Fundición, Silo blindado, Campo de entrenamiento,
  Taller de robots, Helipuerto, Torreta (ametralladora, misiles o láser), Barrera, Radar, Laboratorio, Generador
  y decoración (sacos, banderas, antenas, carpas, contenedores, jeep).
- **Parcelas desbloqueables**: zonas llenas de chatarra y matorrales que se despejan pagando recursos.
- **Economía**: dinero, raciones y metal con producción en tiempo real (también estando fuera, hasta 8 h), silos que
  limitan la capacidad y créditos que se ganan jugando y sirven para acelerar.
- **4 tropas** con piedra-papel-tijera: Soldado, Francotirador, Tanque y Dron artillero.
- **6 invasores** con silueta y comportamiento propios: Brutus (mutante), Chispa (ciborg), Lanzarrocas (robot),
  Zángano (dron volador), Ciborg Élite y el jefe **Titán Mecánico**.
- **Oleadas desde el cielo**: los invasores caen en cápsulas de aterrizaje con humo, impacto, cráter y sacudida de
  cámara. El Titán desciende bajo la sombra de una nave nodriza.
- **Combate con efectos**: A\* para rodear barreras, separación entre unidades, ataques con anticipación y retroceso,
  balas trazadoras, obuses, granadas, plasma, misiles con estela, láser, números de daño, edificios que se agrietan,
  humean, arden y se derrumban por etapas, y cámara lenta al destruir el Cuartel General enemigo. Con Helipuerto
  puedes pedir un bombardeo por ataque.
- **Campaña** de 10 capítulos en un mapa de archipiélago, con diálogos breves y humor (Coronela Brava y Cabo Patata),
  además de campamentos rivales procedurales y un ranking local.
- **Progresión**: XP y niveles, 16 misiones, tutorial de 5 órdenes, reporte de ataques recibidos.
- **Interfaz militar**: marcos de chapa con remaches, franjas de advertencia, botones con relieve que rebotan,
  iconos dibujados por código y pantalla de carga con consejos.
- **Guardado** automático en `localStorage` (cada 10 s y al cerrar). Exportar e importar en JSON.
  **Las partidas de la versión 1 se convierten solas** al nuevo formato.
- **Responsive**: ratón en PC y táctil en móvil (tocar, arrastrar y pellizcar).

## Cómo jugar

1. Sigue el tutorial: construye un Cultivo hidropónico, recoge recursos, levanta un Campo de entrenamiento,
   entrena 3 Soldados y ataca.
2. Toca un edificio con burbuja para **recoger** lo producido.
3. Toca un edificio para **Mejorar**, **Mover**, ver **Info**, **Vender** o **Acelerar**. Arrastrar el edificio
   seleccionado también lo mueve.
4. Toca una **parcela bloqueada** para despejarla (tiene que estar al lado de una abierta).
5. En **Atacar → Campaña** juega los capítulos en orden. En **Campamentos** hay rivales procedurales.
6. Durante el ataque elige una tropa abajo y toca fuera de la **zona roja** para desplegarla. Los invasores llegan en
   oleadas. Con Helipuerto, pulsa **Bombardeo** y toca el objetivo.
7. Estrellas: una por llegar al 50 % de destrucción, otra por destruir el Cuartel General y otra por llegar al 100 %
   (y vencer al jefe, si lo hay).

**Ventajas:** el Soldado gana al Francotirador; el Francotirador derriba Drones y Zánganos; el Dron arrasa grupos de
Soldados; el Tanque aplasta barreras y va a por las torretas.

## Controles

| Acción | PC (ratón) | Móvil (táctil) |
|---|---|---|
| Mover la cámara | Arrastrar el mapa | Arrastrar con un dedo |
| Zoom | Rueda | Pellizcar |
| Seleccionar o recoger | Clic | Tocar |
| Colocar edificio | Clic en la casilla y **Confirmar** (o clic otra vez en el mismo sitio) | Igual |
| Mover edificio | Arrastrar el edificio seleccionado | Igual |
| Desplegar tropas | Clic fuera de la zona roja | Tocar fuera de la zona roja |

## Ejecutarlo en local

**Doble clic:** abre `index.html`. Al detectar `file://`, el juego carga `js/bundle.js` (el mismo código unido en un
archivo), porque los navegadores bloquean los módulos ES abiertos desde disco.

**Servidor local (recomendado para desarrollar):**

```bash
python -m http.server 8000   # o: npx serve .
```

Abre <http://localhost:8000>.

- Si cambias archivos de `js/`, regenera el bundle con `node tools/bundle.mjs` (requiere Node.js).
- `?fps` muestra FPS y milisegundos por frame. `?dia` y `?noche` fijan la hora del día.

## Publicarlo en GitHub Pages

1. Crea un repositorio vacío en GitHub llamado `fortaleza-viva`.
2. Sube el código:
   ```bash
   git remote add origin https://github.com/TU_USUARIO/fortaleza-viva.git
   git push -u origin main
   ```
3. En GitHub ve a **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
4. Elige la rama `main` y la carpeta `/ (root)` y pulsa **Save**.
5. En uno o dos minutos estará en `https://TU_USUARIO.github.io/fortaleza-viva/`.

## Estructura del proyecto

```
fortaleza-viva/
├── index.html            # página, pantalla de carga y cargador (módulos o bundle)
├── css/styles.css        # interfaz militar
├── js/
│   ├── main.js           # arranque, bucle, entrada y acciones
│   ├── data.js           # TODOS los nombres y números (edificios, tropas, invasores, campaña, misiones)
│   ├── state.js          # estado, guardado y migración v1 -> v2
│   ├── map.js            # reglas de la cuadrícula y parcelas
│   ├── buildings.js      # producción, mejoras, venta y entrenamiento
│   ├── enemy.js          # campamentos procedurales, oleadas, ataques recibidos y ranking
│   ├── combat.js         # núcleo del ataque: despliegue, bombardeo, derrumbes, estrellas y botín
│   ├── combat-ai.js      # IA: objetivos, A*, separación, proyectiles, torretas y daño
│   ├── waves.js          # cápsulas de aterrizaje y nave nodriza
│   ├── campaign.js       # campaña, mapa del archipiélago y diálogos
│   ├── ui.js · menus.js  # HUD, ventanas y paneles
│   ├── missions.js       # misiones y tutorial
│   ├── audio.js          # sonidos con Web Audio API
│   ├── input.js · utils.js
│   ├── render/
│   │   ├── palette.js    # paleta (24 colores) y reglas de estilo
│   │   ├── textures.js   # ruido procedural, caché de sprites y texturas de material
│   │   ├── isometric.js  # proyección, cámara, zoom, límites suaves y sacudida
│   │   ├── shapes.js     # primitivas isométricas (cajas, cilindros, hangares, ventanas…)
│   │   ├── buildingsArt.js # arte de cada edificio por nivel y facción
│   │   ├── unitsArt.js   # tropas e invasores animados por piezas
│   │   ├── icons.js      # iconos de interfaz y retratos dibujados por código
│   │   └── scene.js      # composición del frame, noche y luces
│   ├── world/
│   │   ├── terrain.js    # terreno por semilla
│   │   ├── paths.js      # A* y caminos automáticos
│   │   └── ambient.js    # patrullas, helicóptero, nubes y día/noche
│   ├── fx/particles.js   # humo, chispas, polvo, piezas, números de daño y cráteres
│   └── bundle.js         # GENERADO para abrir con doble clic
├── tools/
│   ├── bundle.mjs        # genera js/bundle.js
│   └── fixtures/partida-v1.json  # partida real de la v1 para probar la migración
├── docs/
│   ├── DISEÑO.md         # mecánicas, fórmulas, estilo visual y cómo ampliar el juego
│   └── img/              # capturas de antes y después
├── LICENSE (MIT) · README.md · .gitignore
```

Para rebalancear el juego edita solo **`js/data.js`**. El estilo visual y los pasos para agregar un edificio o un
enemigo están en [`docs/DISEÑO.md`](docs/DISEÑO.md).

## Hoja de ruta

- [ ] Modo defensa en vivo: oleadas que aterrizan en tu propia base y tus torretas que pelean (hoy es un reporte simulado).
- [ ] Multijugador real (atacar bases de otros jugadores).
- [ ] Mejoras de tropas en el Laboratorio por tipo y Mecha pesado.
- [ ] Eventos temporales, misiones diarias y clima con lluvia.
- [ ] PWA instalable.

## Licencia

[MIT](LICENSE).

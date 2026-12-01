# 🏰 Fortaleza Viva

Juego de navegador de **construcción de base y estrategia** con ambientación de fantasía medieval colorida.
Levanta tu aldea, produce oro, comida y madera, entrena un ejército y conquista fortalezas rivales
generadas proceduralmente. Hecho con HTML5, CSS y JavaScript puro: sin frameworks, sin dependencias y sin build.

> Juego 100 % original: todo el arte se dibuja por código (canvas + emojis del sistema) y los sonidos se
> sintetizan con Web Audio API. No usa assets de terceros.

![Captura de Fortaleza Viva](docs/captura.jpg)
<!-- Sustituye docs/captura.jpg por tu propia captura o GIF cuando quieras -->

---

## ✨ Características

- **Base isométrica de 30×30**: construye, mejora (niveles 1–5), mueve y vende edificios.
- **Economía**: oro, comida y madera que se producen en tiempo real (también estando fuera, hasta 8 h), almacenes que limitan la capacidad y gemas 💎 que se ganan jugando y sirven para acelerar.
- **Edificios**: Ayuntamiento, Granja, Mina, Aserradero, Almacén, Cuartel, Torre defensiva, Muralla y decoración (Árbol, Flores, Fuente).
- **4 tropas con piedra-papel-tijera**: Guerrero, Arquero, Gigante y Mago.
- **Ataques en tiempo real** contra bases enemigas procedurales con dificultad creciente: despliegas tropas tocando el mapa, las torres disparan, los defensores salen del cuartel enemigo y consigues de 0 a 3 estrellas y botín.
- **Defensa**: al volver, recibes un reporte de los ataques que sufrió tu aldea mientras no estabas.
- **Progresión**: XP y niveles, 14 misiones con recompensas, tutorial guiado de 5 pasos y ranking local con rivales ficticios.
- **Guardado automático** en `localStorage` cada 10 s y al cerrar la pestaña. Exportar e importar partida en JSON.
- **Responsive**: ratón en PC, táctil en móvil (tocar, arrastrar y pellizcar para hacer zoom).

## 🎮 Cómo jugar

1. Sigue el **tutorial**: construye una Granja, recoge recursos, construye un Cuartel, entrena tropas y ataca.
2. Toca un edificio con burbuja para **recoger** lo que ha producido.
3. Toca un edificio para ver su panel: **Mejorar**, **Mover**, **Info**, **Vender** o **Acelerar** si está en obras.
4. Mejora el **Ayuntamiento**: su nivel limita el nivel y la cantidad del resto de edificios.
5. En **Atacar** elige un rival (Normal, Difícil o Muy difícil). Selecciona una tropa abajo y toca fuera de la zona roja para desplegarla.
6. Las estrellas: ⭐ por llegar al 50 % de destrucción, ⭐ por destruir el Ayuntamiento y ⭐ por llegar al 100 %.

**Consejos:** el Guerrero gana al Arquero; el Arquero, al Mago y al Gigante; el Mago arrasa grupos de Guerreros; el Gigante derriba murallas y va a por las torres.

## 🕹️ Controles

| Acción | PC (ratón) | Móvil (táctil) |
|---|---|---|
| Mover la cámara | Arrastrar el mapa | Arrastrar con un dedo |
| Zoom | Rueda del ratón | Pellizcar con dos dedos |
| Seleccionar o recoger | Clic en el edificio | Tocar el edificio |
| Colocar edificio | Clic en la casilla y luego ✔ Confirmar (o clic otra vez en el mismo sitio) | Igual, tocando |
| Mover edificio | Arrastrar el edificio seleccionado, o botón ✋ Mover | Igual |
| Desplegar tropas | Clic fuera de la zona roja | Tocar fuera de la zona roja |

## 💻 Ejecutarlo en local

**Opción 1, doble clic:** abre `index.html` directamente. Al detectar `file://`, el juego carga `js/bundle.js`
(el mismo código unido en un solo archivo), porque los navegadores bloquean los módulos ES abiertos desde disco.

**Opción 2, servidor local (recomendada para desarrollar):** usa los módulos ES de `js/`.

```bash
# con Python
python -m http.server 8000
# o con Node.js
npx serve .
```

Luego abre <http://localhost:8000>.

> Si modificas archivos de `js/`, vuelve a generar el bundle para que el doble clic use tus cambios:
> `node tools/bundle.mjs` (requiere Node.js; no hace falta para jugar ni para GitHub Pages).

## 🚀 Publicarlo en GitHub Pages

1. Crea un repositorio vacío en GitHub llamado `fortaleza-viva` (sin README ni licencia).
2. En la carpeta del proyecto ejecuta:
   ```bash
   git remote add origin https://github.com/TU_USUARIO/fortaleza-viva.git
   git branch -M main
   git push -u origin main
   ```
3. En GitHub ve a **Settings → Pages**.
4. En **Build and deployment → Source** elige **Deploy from a branch**.
5. En **Branch** elige `main` y la carpeta `/ (root)` y pulsa **Save**.
6. Espera uno o dos minutos: tu juego estará en `https://TU_USUARIO.github.io/fortaleza-viva/`.

## 📁 Estructura del proyecto

```
fortaleza-viva/
├── index.html          # página y cargador (módulos ES por http, bundle por file://)
├── css/
│   └── styles.css      # estilos del HUD, menús y animaciones
├── js/
│   ├── main.js         # arranque, bucle del juego, control de entrada y acciones
│   ├── state.js        # estado global + guardado/carga/exportar/importar
│   ├── data.js         # edificios, tropas, costes, misiones y fórmulas (todo configurable)
│   ├── map.js          # cuadrícula isométrica, cámara y reglas de colocación
│   ├── buildings.js    # producción, mejoras, tiempos, venta y entrenamiento
│   ├── combat.js       # modo ataque: IA de tropas, torres, estrellas y botín
│   ├── enemy.js        # bases enemigas procedurales, ataques recibidos y ranking
│   ├── ui.js           # HUD, avisos, modal, panel de selección, tutorial y HUD de batalla
│   ├── audio.js        # efectos de sonido con Web Audio API
│   ├── utils.js        # eventos, tweens, azar con semilla y formato
│   ├── render.js       # dibujo del mundo en canvas (extra: separa el render de map.js)
│   ├── input.js        # ratón/táctil: tocar, arrastrar, pellizcar (extra)
│   ├── menus.js        # contenido de las ventanas (extra: mantiene ui.js por debajo de 400 líneas)
│   ├── missions.js     # misiones y tutorial (extra)
│   └── bundle.js       # GENERADO: todo lo anterior en un archivo para abrir con doble clic
├── tools/
│   └── bundle.mjs      # genera js/bundle.js (opcional)
├── docs/
│   └── DISEÑO.md       # mecánicas y fórmulas de balance
├── .gitignore
├── LICENSE             # MIT
└── README.md
```

Para cambiar el balance (costes, producción, vida, daño, tiempos, misiones…) edita solo **`js/data.js`**.
Las fórmulas están explicadas en [`docs/DISEÑO.md`](docs/DISEÑO.md).

## 🗺️ Hoja de ruta

- [ ] Multijugador real: atacar bases de otros jugadores (backend con WebSockets o Firebase).
- [ ] Más edificios: herrería (mejora de tropas), mercado (intercambio de recursos), hechizos.
- [ ] Eventos temporales y misiones diarias.
- [ ] Clanes y alianzas con donación de tropas.
- [ ] Repeticiones de ataques y defensa activa en tiempo real.
- [ ] Pathfinding A* para que las tropas rodeen las murallas.
- [ ] PWA instalable con modo offline.

## 📄 Licencia

[MIT](LICENSE): puedes usarlo, modificarlo y distribuirlo libremente.

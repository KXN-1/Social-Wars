# Documento de diseño — Fortaleza Viva

Este documento explica las mecánicas y las fórmulas de balance. **Todos los números viven en `js/data.js`**
(`CONFIG`, `SCALE`, `BUILDINGS`, `TROOPS`, `MISSIONS`), así que se puede rebalancear el juego sin tocar la lógica.

## 1. Bucle principal

```
construir → producir → recoger → entrenar → atacar → botín + XP → mejorar → …
```

- La economía avanza con el **tiempo real** (`Date.now()`): obras, producción y entrenamiento siguen aunque la pestaña esté oculta.
- Al cargar la partida se aplica el tiempo transcurrido desde el último guardado, con un **máximo de 8 h** (`CONFIG.offlineMaxHours`).
- Se guarda en `localStorage` cada 10 s (`CONFIG.saveIntervalMs`), al ocultar la pestaña y al cerrarla.

## 2. Fórmulas de escalado

Con `n` = nivel del edificio o tropa (1–5):

| Concepto | Fórmula | Constante |
|---|---|---|
| Coste para alcanzar el nivel n | `costeBase × 1.6^(n−1)` | `SCALE.cost` |
| Producción por hora | `base × 1.4^(n−1)` | `SCALE.production` |
| Vida de edificios | `base × 1.35^(n−1)` | `SCALE.hp` |
| Daño de tropas y torres | `base × 1.25^(n−1)` | `SCALE.damage` |
| Vida de tropas | `base × 1.2^(n−1)` | `SCALE.troopHp` |
| Tiempo de obra | `tiempoBase × 2.2^(n−1)` | `SCALE.time` |
| Capacidad (Ayuntamiento/Almacén) | `base × 1.5^(n−1)` | `SCALE.capacity` |
| Capacidad de ejército por cuartel | `15 × 1.3^(n−1)` | `SCALE.army` |
| XP para pasar del nivel de jugador L al L+1 | `100 × 1.45^(L−1)` | `SCALE.xp` |
| Gemas para acelerar | `ceil(minutosRestantes × 1)` (mínimo 1) | `CONFIG.gemsPerMinute` |

Ejemplo: una Granja (coste base 60 🪙 + 40 🪵, 300 🍖/h) a nivel 3 cuesta `60×1.6² ≈ 154 🪙` y `102 🪵`,
y produce `300×1.4² = 588 🍖/h`.

## 3. Edificios

| Edificio | Tamaño | Coste base | Tiempo | Función |
|---|---|---|---|---|
| Ayuntamiento | 3×3 | 400 🪙 400 🪵 | 40 s | Capacidad base de 1000. Su nivel es el **nivel máximo** del resto de edificios y define cuántos de cada tipo puedes tener (`maxCount`). Para subirlo hace falta nivel de jugador `[1, 2, 4, 6, 9]`. |
| Granja | 2×2 | 60 🪙 40 🪵 | 10 s | 300 🍖/h |
| Mina | 2×2 | 60 🍖 60 🪵 | 15 s | 240 🪙/h |
| Aserradero | 2×2 | 60 🪙 40 🍖 | 12 s | 270 🪵/h |
| Almacén | 2×2 | 150 🪙 200 🪵 | 20 s | +1500 de capacidad de cada recurso |
| Cuartel | 3×3 | 200 🪙 150 🪵 | 20 s | +15 de capacidad de ejército. Cada cuartel entrena en paralelo (más velocidad). |
| Torre defensiva | 2×2 | 250 🪙 150 🪵 | 25 s | 20 de daño, alcance 6, 1 disparo/s |
| Muralla | 1×1 | 15 🪙 | 2 s | Bloquea a las tropas atacantes |
| Árbol / Flores / Fuente | 1×1 / 2×2 | 20 🪙 / 15 🍖 / 300 🪙 | 1–5 s | Decoración: XP al colocar (3 / 2 / 20) |

- **Constructores:** 2 obras simultáneas (`CONFIG.builders`). Murallas y decoración no ocupan constructor.
- **Buffer de producción:** cada productor guarda hasta 8 h de producción. La burbuja de recoger aparece a partir del 2 % del buffer.
- **Venta:** devuelve el 50 % del coste del nivel actual (`CONFIG.sellRefund`).
- Mientras un edificio se mejora sigue produciendo al nivel anterior.

## 4. Tropas (piedra-papel-tijera)

| Tropa | ❤️ | ⚔️ | Alcance | Velocidad | 🏠 | Coste | Ventaja (×daño) |
|---|---|---|---|---|---|---|---|
| Guerrero | 110 | 14 | cuerpo a cuerpo | 1.3 | 1 | 30 🍖 | ×1.6 vs Arquero, ×1.2 vs Gigante |
| Arquero | 50 | 11 | 4 | 1.4 | 1 | 35 🍖 15 🪙 | ×1.6 vs Mago, ×1.3 vs Gigante |
| Gigante | 600 | 20 | cuerpo a cuerpo | 0.7 | 4 | 120 🍖 40 🪙 | ×3 vs Muralla, ×1.3 vs edificios. Prefiere atacar defensas. |
| Mago | 75 | 26 (área 1.3) | 3 | 1.1 | 3 | 90 🍖 80 🪙 | ×1.6 vs Guerrero; el daño en área castiga a los grupos |

- El **nivel de las tropas** es el nivel del mejor Cuartel. El Gigante necesita Cuartel 2 y el Mago, Cuartel 3.
- La cola de entrenamiento avanza a `nº de cuarteles` veces la velocidad normal.

## 5. Combate

- **Despliegue:** se toca el mapa fuera de la *zona roja* (1 casilla alrededor de cada edificio vivo).
- **IA de tropas atacantes:** buscan el edificio vivo más cercano (sin contar murallas ni decoración). El Gigante va primero a por las torres. Si un defensor se acerca a menos de 3 casillas, se defienden.
- **Murallas:** si el siguiente paso de una tropa cae en una muralla viva, la tropa la ataca hasta romperla.
- **Torres:** disparan a la tropa atacante más cercana dentro de su alcance.
- **Defensores:** si la base tiene Cuartel, al acercarse un atacante a menos de 7 casillas salen `min(10, nivel)` tropas defensoras que persiguen al atacante más cercano.
- **Duración:** máximo 3 min (`CONFIG.attackSeconds`). Termina también al llegar al 100 % o cuando no quedan atacantes vivos ni en reserva.
- **Estrellas:** ⭐ ≥ 50 % de destrucción · ⭐ Ayuntamiento destruido · ⭐ 100 %. El porcentaje no cuenta murallas ni decoración.
- **Botín:** `botínBase × %destrucción`, limitado por tu capacidad. `botínBase ≈ 180 + 140 × nivel` de oro y comida y `150 + 120 × nivel` de madera (±20 %).
- **XP:** `10 + %/2 + 20 × estrellas + 3 × nivelEnemigo`.
- **Trofeos:** con victoria, `trofeosBase × estrellas / 3` (`trofeosBase = 8 + 2 × nivel`); con derrota, −5.
- Las tropas que no se despliegan y las que sobreviven **vuelven al ejército**.

## 6. Bases enemigas procedurales

Se generan con una semilla (`mulberry32`), así que la misma semilla produce siempre la misma base:

- Ayuntamiento en el centro, de nivel `1 + nivel/2`.
- Anillo de murallas (desde el nivel 2) de radio `3 + nivel/3` (máx. 6), con huecos que disminuyen con el nivel.
- Torres dentro del anillo: `ceil(nivel/2)` (máx. 6).
- Fuera del anillo: `1 + nivel/2` productores de cada tipo, almacenes, cuartel (desde el nivel 2) y árboles.
- Nivel de cada edificio: `1 + (nivel−1)/2` (+1 con un 30 % de probabilidad), máximo 5.
- **Dificultad creciente:** se ofrecen 3 rivales de nivel `campaña`, `campaña+1` y `campaña+2`. Ganar contra un nivel ≥ campaña sube la campaña.

## 7. Ataques recibidos (simulados)

Si estuviste fuera ≥ 20 min y eres nivel 2 o más, se simulan `min(3, 1 + horas/2)` ataques:

- Poder del atacante: `(12 + 9 × nivelJugador) × aleatorio(0.6–1.4)`.
- Defensa: `Σ(nivelTorre × 14) + Σ(nivelMuralla) + 8 × nivelAyuntamiento`, × aleatorio(0.7–1.3).
- Si la defensa gana: +4 trofeos. Si no: pierdes entre el 2 % y el 5 % de cada recurso y hasta 6 trofeos.

## 8. Progresión

- **XP:** construir y mejorar (`xp del edificio × nivel`), recoger (1 XP cada 40 recursos), entrenar (1 por tropa), atacar.
- **Subir de nivel:** +3 💎 y desbloquea edificios (`reqLevel`).
- **Misiones:** 14 logros con recompensa en gemas (`MISSIONS`), basados en estadísticas (`state.stats`).
- **Tutorial:** 5 pasos (Granja → recoger → Cuartel → entrenar 3 → atacar) con +10 💎 al completarlo.
- **Ranking:** 15 rivales ficticios cuyos trofeos crecen con los días desde que empezaste la partida.

## 9. Arquitectura

- `state` es el único objeto persistente. Los módulos se comunican con un bus de eventos (`on`/`emit` en `utils.js`).
- Render: canvas 2D isométrico. Las cajas de los edificios se dibujan con 3 polígonos y un emoji encima; se ordenan por profundidad (`x + y`).
- El suelo se dibuja una sola vez en un canvas aparte (caché) para ir rápido en móvil.
- `js/bundle.js` se genera con `tools/bundle.mjs` y solo se usa al abrir con doble clic (`file://`).

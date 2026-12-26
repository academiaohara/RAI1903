# RAI Heads — medidas tomadas del juego de referencia

Fuente: el SWF que aportó el usuario (Flash 9, ActionScript 3, física Box2D). Se leyó **solo como datos** (descompresión y lectura del bytecode en una carpeta aislada; nunca se ejecutó). De ahí se toman **medidas y parámetros de jugabilidad**, no código, gráficos, sonidos ni nombres: el juego sigue siendo un diseño propio.

## Mundo

| Parámetro | Original | Notas |
|---|---|---|
| Escenario | 800 × 480 px, 30 fps | Física en píxeles (`worldScale = 1`) |
| Paso de física | 3 × (1/96 s) por fotograma | ≈ 0,94 × tiempo real |
| Gravedad | 300 px/s² | A las cabezas se les suma +5 a `vy` por fotograma (caen más que el balón) |
| Suelo | y = 460 | Caja de 800 × 20 centrada en y = 470 |
| Paredes | x = −5 y x = 805; techo y = −5 | Más rampas inclinadas en las esquinas superiores (cajas 60 × 200 a 45°, y laterales/techo inclinados 8°) |
| Larguero | caja 80 × 10 en (40, 345) y (760, 345) | Portería: 80 px de fondo y ~115 px de alto |

## Cuerpos

| Cuerpo | Original | Equivalente RAI (×1,25) | RAI ahora |
|---|---|---|---|
| Cabeza | círculo r = 20, densidad 100, fricción 0, rebote 0,01, rotación fija | r 25 | **26** (antes 38) |
| Cabeza grande / pequeña | escala ×1,5 / ×0,5 | 37 / 13 | **39 / 14** (antes 55 / 25) |
| Bota | caja 40 × 10, densidad 2, fricción 0,5, **rebote 1**, unida a la cabeza con articulación de giro con motor | — | dibujada y escalada con la cabeza |
| Balón | círculo r = 10, densidad 1,5, fricción 1, **rebote 0,6** | r 12,5 | **13** (antes 16); grande 23, pequeño 8 |
| Portería (alto) | ~115 px | ~120 | **122** (larguero en y = 368; antes 140) |

Posiciones iniciales: jugador humano a la **derecha** (x = 600), rival a la izquierda (x = 200), cabezas en y = 440; balón en (400, 230) con velocidad aleatoria.

## Control

- **Carrera**: cada fotograma `xspeed += 50 + 30·nivel + 30·(objeto velocidad)` en la dirección pulsada y después `xspeed *= 0,7` → arranque casi instantáneo, tope ≈ 2,3 × el empuje (≈ 117 px/s base, ≈ 467 con 5 niveles). La mejora es muy decisiva.
- **Salto**: solo en el suelo; `vy = −150 − 30·nivel − 50·(objeto salto)`. Base muy corta (~1,2 radios de cabeza), crece mucho con las mejoras.
- **Chut**: un motor gira la bota hacia un ángulo objetivo (velocidad −6 a −12 según el tramo); con la pierna rota no se puede. El balón sale por choque físico con la bota (rebote 1), no por un impulso fijo.
- **CPU**: misma lógica con `AI_levelNum`; su velocidad crece ≈ `(30 + 20·obj) · (1 + nivel/20)` y su salto `−175 − 4·nivel`.

## Qué se ha aplicado ya (2026-11-19)

- Tamaños de cabeza, balón y portería a las proporciones de la tabla (constantes `HEAD_R`, `BALL_R`, `GOAL_TOP`… al principio de `engine.ts`), alcance del chut, cuerpo y bota proporcionales a la cabeza, y salto base 610 → 570 para mantener la relación con la portería más baja.

## Física aplicada (2026-11-19, a petición del usuario)

1. Rebote del balón 0,78 → **0,6** (`BALL_RESTITUTION`).
2. Progresión de mejoras: carrera `270 + 46·nivel` (5 niveles ≈ ×1,85) y salto `500 + 45·nivel`.
3. **Chut físico**: la pierna es una paleta con bisagra bajo la cabeza (largo 1,6 r, radio 0,3 r) que en reposo cuelga hacia delante y al chutar sube 1,3 rad en 0,12 s; el balón sale por el choque (rebote 1) según el punto y la velocidad de contacto. La mejora Disparo multiplica la velocidad de la pierna. En reposo también bloquea.
4. **Rampas** de 45° en las dos esquinas superiores (`CORNER_RAMPS`).
5. ~~Jugador humano a la derecha~~ — descartado por el usuario: el local juega a la izquierda y el visitante a la derecha (la opción `humanOnRight` queda en el motor sin usar). El marcador muestra los clubes en el orden del campo.

### Ajustes posteriores (2026-11-19)

- Velocidad de carrera rebajada a `200 + 34·nivel` (los jugadores iban demasiado rápido).
- Sin aviso «¡AL PALO!».
- CPU: no salta a balones bajos (antes se los dejaba pasar por debajo en el saque).

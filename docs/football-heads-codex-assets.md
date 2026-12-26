# RAI Heads — imágenes pendientes (encargo para Codex)

**Actualización 2026/27 (21 de noviembre):** la selección antigua de jugadores de la sección 1 ha sido sustituida por los 60 nombres y fotos preparados por el usuario en `Football heads/`. El catálogo vigente es `data/football-heads/players-2026-27.json`; las nuevas cabezas son PNG de 160 × 160 en estilo pixelado bajo `public/juegos/football-heads/cabezas/2026-27/`. La tabla de 2025/26 de este documento queda solo como referencia histórica y no debe usarse para generar ni seleccionar jugadores actuales.

El juego (`/juegos/football-heads`) ya funciona sin imágenes: todo se dibuja por código. Este documento lista las imágenes que faltan para darle el aspecto definitivo. **Cada imagen es opcional e independiente**: en cuanto un archivo existe y está registrado en el manifiesto, el juego lo usa; si falta, sigue el dibujo procedural.

## Cómo entregar cada imagen

1. Guarda el archivo en la ruta indicada dentro de `public/juegos/football-heads/`.
2. Regístralo en [`lib/football-heads/art-manifest.ts`](../lib/football-heads/art-manifest.ts) (solo archivos que existan: así no hay peticiones 404).
3. Comprueba: `npm run typecheck`, `npm run lint` y abre `/juegos/football-heads` → Amistoso.

```ts
// lib/football-heads/art-manifest.ts (ejemplo)
heads: { "real-aviles-industrial-head-1": "/juegos/football-heads/cabezas/real-aviles-industrial-head-1.png" },
backgrounds: { classic: "/juegos/football-heads/escenarios/classic.webp" },
ball: "/juegos/football-heads/balon.png",
pickups: { speed: "/juegos/football-heads/objetos/speed.png" },
```

## Estilo común

- Caricatura cartoon 2D de juego de navegador: cabeza enorme, contorno grueso oscuro (`#0b1b2c`), sombreado de 2–3 tonos planos, brillo suave arriba a la izquierda. Nada de fotorrealismo.
- Paleta de la interfaz: azul noche `#111d33`, lima `#c5f477`, crema `#fff0bc`, ámbar `#ffe08a`.
- Diseño original: no copiar sprites, personajes ni fondos de Sports Heads, Football Heads, Head Soccer ni otros juegos.
- Exportar PNG con transparencia real (sin fondo blanco ni tablero de ajedrez «pintado») y comprimir (≤ 150 KB por cabeza, ≤ 600 KB por fondo).

## 1. Cabezas de jugador (prioridad alta) — 120 archivos

- Ruta: `public/juegos/football-heads/cabezas/{id}.png` (el `id` de la tabla).
- Lienzo: **512 × 512 px**, PNG transparente.
- La cabeza (cráneo + cara, sin cuello ni camiseta) es un círculo de **≈ 400 px de diámetro centrado**; pelo, orejas y barba pueden sobresalir hasta el borde. El juego dibuja el lienzo a 2,6 veces el radio de colisión, así que lo que quede fuera del círculo central es decorativo.
- **Mirando a la derecha** (perfil tres cuartos). El juego la voltea para el equipo visitante.
- Expresión decidida/competitiva, boca cerrada o media sonrisa. Sin texto ni dorsal (el juego dibuja camiseta, bota y nombre).
- Rasgos reconocibles en tono amable, sin burla. Usa como referencia solo fotos con permiso del club (la plantilla del Real Avilés está en `public/plantilla/`). Si no hay referencia, crea un jugador genérico coherente con el estilo indicado (balanced/power/agile) y anótalo en el PR.
- Prioridad: primero las 3 del **Real Avilés Industrial**, luego el resto del grupo I y por último el grupo II (cuyos nombres aún son «Jugador 1/2/3»: genéricos).

Prompt base (rellenar `{nombre}`, `{rasgos}`):

> Cartoon football-game head sprite of {nombre}, {rasgos}, huge round head, three-quarter view facing right, thick dark outline, flat cel shading with 3 tones, soft top-left highlight, determined expression, no neck, no shirt, no text, centered on a 512×512 transparent background, head about 400 px wide.

| Club | Colores | Cabezas (`id` → jugador · dorsal · estilo) |
|---|---|---|
| Real Avilés Industrial (G1) | #214C9B / #FFFFFF | `real-aviles-industrial-head-1` Javi Cueto #10 (balanced)<br>`real-aviles-industrial-head-2` Kevin Bautista #8 (power)<br>`real-aviles-industrial-head-3` Jean-Sylvain Babin #5 (agile) |
| Racing Club Ferrol (G1) | #166534 / #FFFFFF | `ferrol-head-1` Álvaro Giménez #20 (balanced)<br>`ferrol-head-2` Pascu #10 (power)<br>`ferrol-head-3` Antón Escobar #9 (agile) |
| CD Lugo (G1) | #DC2626 / #FFFFFF | `lugo-head-1` Iker Unzueta #19 (balanced)<br>`lugo-head-2` Nicolás Reniero #15 (power)<br>`lugo-head-3` Álex Balboa #8 (agile) |
| Pontevedra CF (G1) | #7A1435 / #FFFFFF | `pontevedra-head-1` Alain Ribeiro #6 (balanced)<br>`pontevedra-head-2` Alex Comparada #22 (power)<br>`pontevedra-head-3` João Resende #14 (agile) |
| Zamora CF (G1) | #DC2626 / #111827 | `zamora-head-1` Kike Márquez #7 (balanced)<br>`zamora-head-2` Javier Carbonell #17 (power)<br>`zamora-head-3` Mario Losada #9 (agile) |
| CD Arenteiro (G1) | #15803D / #FFFFFF | `arenteiro-head-1` Víctor Mingo #18 (balanced)<br>`arenteiro-head-2` Álvaro Bastida #25 (power)<br>`arenteiro-head-3` Diego Moreno #15 (agile) |
| Unionistas de Salamanca CF (G1) | #111827 / #FFFFFF | `unionistas-head-1` Álvaro Gómez #11 (balanced)<br>`unionistas-head-2` Carlos de la Nava #10 (power)<br>`unionistas-head-3` Víctor Olmedo #2 (agile) |
| SD Ponferradina (G1) | #1D4ED8 / #FFFFFF | `ponferradina-head-1` Slavy #8 (balanced)<br>`ponferradina-head-2` Xemi Fernández #14 (power)<br>`ponferradina-head-3` Andoni López #19 (agile) |
| Real Madrid Castilla (G1) | #FFFFFF / #F8FAFC | `castilla-head-1` César Palacios #10 (balanced)<br>`castilla-head-2` Pol Fortuny #20 (power)<br>`castilla-head-3` Loren Zúñiga #9 (agile) |
| CD Tenerife (G1) | #1D4ED8 / #FFFFFF | `tenerife-head-1` Enric Gallego #18 (balanced)<br>`tenerife-head-2` Jesús de Miguel #9 (power)<br>`tenerife-head-3` Nacho Gil #10 (agile) |
| CD Talavera (G1) | #1E3A8A / #FFFFFF | `talavera-head-1` Gonzalo Di Renzo #7 (balanced)<br>`talavera-head-2` Marcos Moreno #9 (power)<br>`talavera-head-3` Arturo Molina #14 (agile) |
| Merida AD (G1) | #111827 / #F59E0B | `merida-head-1` Javi Areso #11 (balanced)<br>`merida-head-2` Luis Pareja #4 (power)<br>`merida-head-3` Carlos Doncel #10 (agile) |
| Celta de Vigo B (G1) | #0EA5E9 / #FFFFFF | `celta-fortuna-head-1` Hugo González #7 (balanced)<br>`celta-fortuna-head-2` Álvaro Marín #9 (power)<br>`celta-fortuna-head-3` Bernard Somuah #17 (agile) |
| CP Cacereno (G1) | #166534 / #FFFFFF | `cacereno-head-1` Javier Ajenjo #10 (balanced)<br>`cacereno-head-2` Diego Gómez #9 (power)<br>`cacereno-head-3` Miguel Berlanga #17 (agile) |
| CD Guadalajara (G1) | #1D4ED8 / #FFFFFF | `guadalajara-head-1` Unax Álvarez #11 (balanced)<br>`guadalajara-head-2` David Amigo #10 (power)<br>`guadalajara-head-3` Pablo Muñoz #19 (agile) |
| Ourense CF (G1) | #2563EB / #FFFFFF | `ourense-head-1` Jugador 1 #1 (balanced)<br>`ourense-head-2` Jugador 2 #2 (power)<br>`ourense-head-3` Jugador 3 #3 (agile) |
| Arenas Club de Getxo (G1) | #1E3A8A / #FFFFFF | `arenas-head-1` Alex Hidalgo #10 (balanced)<br>`arenas-head-2` Txus Vizcay #2 (power)<br>`arenas-head-3` Álvaro Vázquez #9 (agile) |
| Barakaldo CF (G1) | #DC2626 / #111827 | `barakaldo-head-1` Julen Huidobro #8 (balanced)<br>`barakaldo-head-2` Aitor Galarza #19 (power)<br>`barakaldo-head-3` Sabin Merino #10 (agile) |
| Athletic Club B (G1) | #DC2626 / #FFFFFF | `athletic-bilbao-b-head-1` Ibai Sanz #9 (balanced)<br>`athletic-bilbao-b-head-2` Ibon Sánchez #10 (power)<br>`athletic-bilbao-b-head-3` Eder García #18 (agile) |
| CA Osasuna Promesas (G1) | #DC2626 / #1D2D50 | `osasuna-promesas-head-1` Ander Yoldi #8 (balanced)<br>`osasuna-promesas-head-2` Dani González #9 (power)<br>`osasuna-promesas-head-3` Roberto Arroyo #17 (agile) |
| CD Eldense (G2) | #DC2626 / #FFFFFF | `eldense-head-1` Jugador 1 #1 (balanced)<br>`eldense-head-2` Jugador 2 #2 (power)<br>`eldense-head-3` Jugador 3 #3 (agile) |
| CE Sabadell FC (G2) | #FFFFFF / #1D4ED8 | `sabadell-head-1` Jugador 1 #1 (balanced)<br>`sabadell-head-2` Jugador 2 #2 (power)<br>`sabadell-head-3` Jugador 3 #3 (agile) |
| Atlético Madrileño (G2) | #DC2626 / #FFFFFF | `atletico-madrileno-head-1` Jugador 1 #1 (balanced)<br>`atletico-madrileno-head-2` Jugador 2 #2 (power)<br>`atletico-madrileno-head-3` Jugador 3 #3 (agile) |
| Villarreal CF B (G2) | #FACC15 / #1D4ED8 | `villarreal-b-head-1` Jugador 1 #1 (balanced)<br>`villarreal-b-head-2` Jugador 2 #2 (power)<br>`villarreal-b-head-3` Jugador 3 #3 (agile) |
| CE Europa (G2) | #166534 / #FFFFFF | `europa-head-1` Jugador 1 #1 (balanced)<br>`europa-head-2` Jugador 2 #2 (power)<br>`europa-head-3` Jugador 3 #3 (agile) |
| FC Cartagena (G2) | #1D4ED8 / #FFFFFF | `cartagena-head-1` Jugador 1 #1 (balanced)<br>`cartagena-head-2` Jugador 2 #2 (power)<br>`cartagena-head-3` Jugador 3 #3 (agile) |
| Antequera CF (G2) | #2563EB / #FFFFFF | `antequera-head-1` Jugador 1 #1 (balanced)<br>`antequera-head-2` Jugador 2 #2 (power)<br>`antequera-head-3` Jugador 3 #3 (agile) |
| Algeciras CF (G2) | #1D4ED8 / #FFFFFF | `algeciras-head-1` Jugador 1 #1 (balanced)<br>`algeciras-head-2` Jugador 2 #2 (power)<br>`algeciras-head-3` Jugador 3 #3 (agile) |
| Hércules CF (G2) | #1D4ED8 / #FFFFFF | `hercules-head-1` Jugador 1 #1 (balanced)<br>`hercules-head-2` Jugador 2 #2 (power)<br>`hercules-head-3` Jugador 3 #3 (agile) |
| Real Murcia CF (G2) | #DC2626 / #FFFFFF | `real-murcia-head-1` Jugador 1 #1 (balanced)<br>`real-murcia-head-2` Jugador 2 #2 (power)<br>`real-murcia-head-3` Jugador 3 #3 (agile) |
| AD Alcorcón (G2) | #FACC15 / #111827 | `alcorcon-head-1` Jugador 1 #1 (balanced)<br>`alcorcon-head-2` Jugador 2 #2 (power)<br>`alcorcon-head-3` Jugador 3 #3 (agile) |
| UD Ibiza (G2) | #0EA5E9 / #FFFFFF | `ibiza-head-1` Jugador 1 #1 (balanced)<br>`ibiza-head-2` Jugador 2 #2 (power)<br>`ibiza-head-3` Jugador 3 #3 (agile) |
| CD Teruel (G2) | #DC2626 / #111827 | `teruel-head-1` Jugador 1 #1 (balanced)<br>`teruel-head-2` Jugador 2 #2 (power)<br>`teruel-head-3` Jugador 3 #3 (agile) |
| Gimnàstic de Tarragona (G2) | #166534 / #FFFFFF | `gimnastic-head-1` Jugador 1 #1 (balanced)<br>`gimnastic-head-2` Jugador 2 #2 (power)<br>`gimnastic-head-3` Jugador 3 #3 (agile) |
| Juventud Torremolinos CF (G2) | #1D4ED8 / #FFFFFF | `torremolinos-head-1` Jugador 1 #1 (balanced)<br>`torremolinos-head-2` Jugador 2 #2 (power)<br>`torremolinos-head-3` Jugador 3 #3 (agile) |
| Betis Deportivo (G2) | #15803D / #FFFFFF | `betis-deportivo-head-1` Jugador 1 #1 (balanced)<br>`betis-deportivo-head-2` Jugador 2 #2 (power)<br>`betis-deportivo-head-3` Jugador 3 #3 (agile) |
| SD Tarazona (G2) | #DC2626 / #FFFFFF | `tarazona-head-1` Jugador 1 #1 (balanced)<br>`tarazona-head-2` Jugador 2 #2 (power)<br>`tarazona-head-3` Jugador 3 #3 (agile) |
| Marbella FC (G2) | #1D4ED8 / #FFFFFF | `marbella-head-1` Jugador 1 #1 (balanced)<br>`marbella-head-2` Jugador 2 #2 (power)<br>`marbella-head-3` Jugador 3 #3 (agile) |
| Atlético Sanluqueño (G2) | #DC2626 / #FFFFFF | `atletico-sanluqueno-head-1` Jugador 1 #1 (balanced)<br>`atletico-sanluqueno-head-2` Jugador 2 #2 (power)<br>`atletico-sanluqueno-head-3` Jugador 3 #3 (agile) |
| Sevilla Atlético (G2) | #FFFFFF / #DC2626 | `sevilla-atletico-head-1` Jugador 1 #1 (balanced)<br>`sevilla-atletico-head-2` Jugador 2 #2 (power)<br>`sevilla-atletico-head-3` Jugador 3 #3 (agile) |

## 2. Fondos de estadio (prioridad media) — 3 archivos

- Ruta: `public/juegos/football-heads/escenarios/{arena}.webp` con `arena` = `classic`, `beams`, `bumpers`.
- Lienzo: **2000 × 1120 px** (proporción del juego 1000 × 560), sin transparencia.
- Geometría fija (en píxeles del lienzo 2000 × 1120):
  - Línea de césped (donde botan balón y jugadores): **y = 980**. Debajo, césped visto de frente hasta abajo.
  - Porterías: **no dibujarlas** (las dibuja el juego en x 36–170 y 1830–1964, desde y = 700 hasta 980). Deja esa zona como grada o césped liso.
  - Marcador del juego: franja superior central (x 568–1432, y 38–162) y barras de superdisparo (x 80–480 y 1520–1920, y 60–128): mantener esas zonas oscuras y sin detalle para que se lean.
  - Obstáculos: tampoco se dibujan en el fondo (vigas y rebotadores son del juego).
- Contenido: grada nocturna con público estilizado, focos, valla publicitaria genérica con «RAI 1903» (sin marcas reales), cielo azul noche.
  - `classic`: estadio de noche, colores del Real Avilés (azul `#214C9B` y blanco).
  - `beams`: estadio industrial con estructura metálica y grúas al fondo (guiño a la ría de Avilés).
  - `bumpers`: estadio nocturno con ambiente de feria/neón (cian `#8df3e5`).

Prompt base:

> 2D cartoon side-view football stadium background for an arcade head-soccer game, night, stylised crowd in the stands, floodlights, flat cel shading, thick outlines, grass line exactly at 87.5% of the image height, empty space on both sides near the bottom for goals, dark quiet area at top centre for a scoreboard, no goals, no players, no ball, no real brands, 2000×1120.

## 3. Balón (prioridad media) — 1 archivo

- Ruta: `public/juegos/football-heads/balon.png`, **256 × 256** transparente, balón clásico blanco con pentágonos azul noche, contorno grueso, que ocupe todo el lienzo (círculo de 256 px). El juego lo rota; no añadir sombra en el suelo.

## 4. Insignias de modificadores (prioridad alta · encargo ampliado 2026-11-19) — 22 archivos

**Estado: entregadas las 22 y la pantalla VAR opcional.** Rutas, integración, validación y prompts en [football-heads-assets-batch-03.md](football-heads-assets-batch-03.md). Se conserva debajo el encargo como referencia.

Petición del usuario: diseñar los modificadores/bonificadores. Referencia de **género**: las insignias redondas tipo «estallido» de los juegos de cabezas de navegador (verde = te ayuda, rojo = te perjudica, amarillo = afecta a todo el partido). Diseño propio: no copiar los iconos del original.

Formato (cambia respecto al encargo anterior):
- Ruta `public/juegos/football-heads/objetos/{id}.png`, **160 × 160**, PNG con alfa real.
- **Insignia completa**: estallido/sello de 12–16 puntas que ocupa el lienzo (márgenes de 6 px), relleno del color de su categoría con degradado suave, borde azul noche `#0b1b2c` de 5–6 px y un **símbolo blanco grande** en el centro con contorno oscuro. El juego la dibuja tal cual a 56 px (ya no la recorta en círculo), así que el símbolo debe leerse a ese tamaño. Sin texto salvo en `var`.
- Colores de categoría: verde `#3fcf7a` (ventaja), rojo `#ef4f5f` (penalización), amarillo `#ffcf3a` (neutral). Las 3 familias deben verse como un set coherente.
- Registrar cada archivo en `pickups` de `lib/football-heads/art-manifest.ts`. La leyenda de «Cómo jugar» y el juego las usan automáticamente.

| id | Efecto en el juego | Símbolo sugerido | Categoría |
|---|---|---|---|
| `speed` | Te mueves más rápido | rayo | verde |
| `jump` | Saltas más alto | muelle con flecha arriba | verde |
| `freeze` | Congela al rival | cubito de hielo | verde |
| `biggoal` | Portería rival grande | portería con flechas hacia fuera | verde |
| `grow` | Cabeza gigante | cabeza con flecha arriba | verde |
| `legbreak` | Rival sin patada | bota con vendaje en cruz | verde |
| `charge` | Llena la barra de superdisparo (ampliado) | pila con rayo | verde |
| `slow` | Te mueves más lento | caracol | rojo |
| `lowjump` | Saltas menos | muelle aplastado con flecha abajo | rojo |
| `iceself` | Te congelas tú | cubito de hielo agrietado | rojo |
| `smallgoal` | Portería rival pequeña | portería con flechas hacia dentro | rojo |
| `shrink` | Cabeza mini | cabeza con flecha abajo | rojo |
| `broken` | No puedes chutar | bota rota | rojo |
| `bomb` | El balón es una bomba con cuenta atrás | bomba con mecha | amarillo |
| `deadball` | Balón pesado, sin rebote | balón con pesa | amarillo |
| `bigball` | Balón gigante | balón grande | amarillo |
| `bounce` | Balón elástico | balón con líneas de rebote | amarillo |
| `smallball` | Balón pequeño | balón diminuto | amarillo |
| `streaker` | Un espontáneo cruza el campo | silueta corriendo con bufanda | amarillo |
| `gravity` | Gravedad lunar (ampliado) | luna creciente | amarillo |
| `ghost` | Balón fantasma (ampliado) | balón con ojos de fantasma | amarillo |
| **`var`** | **Nuevo: el siguiente gol lo revisa el VAR** | **pantalla de TV con las letras «VAR» o un monitor con un balón y una lupa** | amarillo |

Prompt base (cambiar símbolo y color):

> Original 2D cartoon power-up BADGE for a football heads browser game: a round 14-point starburst seal filling a 160×160 transparent canvas with 6px margins, {COLOR} fill with a soft radial gradient, thick dark navy #0b1b2c outline, one big bold white {SYMBOL} icon in the centre with a navy outline, flat 2–3 tone cel shading, tiny top-left highlight, readable at 56px, no text, no background, true alpha. Part of a coherent set of 22 badges.

### Extra opcional (si sobra tiempo): pantalla de VAR

- `public/juegos/football-heads/var-pantalla.png`, **640 × 360**, alfa real: monitor/pantalla de revisión estilizada (marco oscuro, rótulo «VAR» arriba, interior vacío y semitransparente). El juego lo superpone en el centro del campo durante la revisión y escribe encima «REVISANDO…», «GOL VÁLIDO» o «GOL ANULADO». Registrar como `varScreen` cuando exista el campo en el manifiesto (lo añade Claude).

## Fuera de alcance de este encargo

- La camiseta y las animaciones siguen siendo procedurales con los colores del club; si más adelante se quieren sprites de cuerpo hará falta ampliar el motor (`drawPlayer` en `lib/football-heads/engine.ts`). La bota se amplió con el encargo de la sección 5 y está entregada en el lote 02.
- Sonidos: se sintetizan en `lib/football-heads/audio.ts`; no hacen falta archivos.

## 5. Bota (prioridad alta · encargo nuevo) — 2 archivos

Petición del usuario: la bota actual no convence; quiere una **más parecida a la de los juegos de cabezas de navegador clásicos** (Sports Heads). Coge de referencia el *tipo* de bota de ese género, no el sprite: dibujo propio, sin copiar.

Qué caracteriza esa bota y hay que conseguir:
- Bota de tacos clásica vista **de perfil**, pequeña y robusta, que asoma justo debajo de la cabeza como si fuera el único pie del muñeco.
- Empeine **negro** brillante, **suela blanca** gruesa con 3–4 tacos grises visibles, puntera redondeada y ligeramente levantada.
- Un trozo corto de **calcetín blanco** saliendo por arriba del tobillo.
- Contorno grueso azul noche `#0b1b2c` y sombreado plano de 2–3 tonos, igual que las cabezas entregadas en el lote 01.
- Sin marcas, logos, textos ni franjas de marcas reales (una franja lisa gris clara opcional).

Archivos:

| Archivo | Contenido |
|---|---|
| `public/juegos/football-heads/bota.png` | Bota normal |
| `public/juegos/football-heads/bota-lesion.png` | Misma bota con un **vendaje/esparadrapo blanco en cruz** (efecto «sin patada»). Opcional: si no existe se usa la normal. |

Geometría (obligatoria, la usa el motor tal cual):
- Lienzo **256 × 128 px**, PNG con alfa real.
- **Mirando a la derecha** (el juego la voltea para el visitante y la gira al chutar).
- El **tobillo** (punto de giro, centro de la parte alta del calcetín) en **x = 64, y = 40**.
- La puntera llega a **x ≈ 240**; la base de los tacos a **y ≈ 118**; el calcetín empieza en **y ≈ 8**. Márgenes transparentes en el resto.
- Se dibuja a unos 58 px de ancho en pantalla: formas grandes y legibles, nada de detalles finos.

Registro en `lib/football-heads/art-manifest.ts`:

```ts
boot: "/juegos/football-heads/bota.png",
bootInjured: "/juegos/football-heads/bota-lesion.png",
```

Mientras no existan, el juego dibuja una bota procedural con estas mismas proporciones (función `drawBoot` en `lib/football-heads/engine.ts`): sirve de guía de tamaño.

Prompt base:

> 2D cartoon football browser-game BOOT SPRITE, single classic black football cleat in strict side view facing RIGHT, glossy black upper, thick white sole with 3–4 grey studs, rounded slightly upturned toe, short white sock cuff at the ankle, thick dark navy outline #0b1b2c, flat cel shading with 2–3 tones, small top-left highlight, no brand logos, no text, no leg, no ground shadow. Transparent 256×128 canvas, ankle/sock top centred at x=64 y=40, toe reaching about x=240, studs bottom at about y=118. Same style as the existing head sprites.

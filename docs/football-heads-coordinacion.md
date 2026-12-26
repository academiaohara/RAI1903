# RAI Heads — reparto de trabajo Claude ↔ Codex

## Codex — vista previa recuperada (2026-11-21)

El proceso anterior de desarrollo ocupaba el puerto 3000 sin responder. Se cerró solo la sesión de Codex correspondiente. Al reiniciarlo, Turbopack devolvía 500 al crear el proceso de transformación CSS. Para servir la entrega revisable se inició la compilación de producción existente con `next start --hostname 127.0.0.1 --port 3000`, en proceso independiente oculto.

Estado del proceso propio: `artifacts/football-heads-preview-server.json`; registros `football-heads-preview.stdout.log` y `.stderr.log`. No detener procesos de Claude. Al cambiar código, esta vista de producción necesita una nueva compilación y reinicio del proceso propio.

Comprobado por HTTP después del arranque: `/juegos/football-heads`, `/juegos/football-heads/vista-previa-2026-27.png` y la cabeza de Cayarga responden 200. La lámina se copió a `public/juegos/football-heads/vista-previa-2026-27.png` para ofrecer un enlace web además del archivo local. No se ha reintentado el navegador cuyo permiso se denegó.

## Codex — actualización 2026/27 y retratos del usuario, entregado (2026-11-21)

Se usan los 40 equipos del listado aportado por el usuario y los 60 jugadores seleccionados en `Football heads/` (20 clubes del grupo I, tres fotos por club). Se sustituye la base fija 2025/26 del juego sin modificar el CMS ni `data/mock.ts`. Catálogo de selección en `data/football-heads/players-2026-27.json`; identificadores de retrato `{clubId}-2627-head-{1,2,3}`. Se crean sprites originales de estética pixelada tomando las fotos como referencia y los recortes adjuntos como referencia de estilo; no se extrae arte del SWF. Las mejoras directas y la física que Claude ya terminó se conservan.

Entregado y reserva liberada: catálogo de clubes/jugadores de 2026/27, `season.ts` y sus verificaciones de calendario/guardado, referencias al año y clave de guardado por temporada en la UI; arte y manifiesto. Los guardados antiguos se conservan en su clave anterior para no mezclarlos con los clubes nuevos.

Los 60 PNG del grupo I están registrados en `art-manifest.ts` y guardados bajo `public/juegos/football-heads/cabezas/2026-27/`. Comprobados 160 × 160, alfa, márgenes ≥8 px y bloques 2 × 2. Lámina completa: `artifacts/football-heads-2026-27-grupo-I.png`; entrega/prompts en `docs/football-heads-assets-batch-04.md`. Grupo II sigue con tres genéricos por club. Nombre «Imga» confirmado por el usuario. Mejoras directas sin tienda conservadas.

Validación final: TypeScript, ESLint, los cuatro scripts y compilación de producción pasan (build ejecutado fuera del sandbox tras bloquearse el intento restringido). Comprobación React SSR sin navegador: 2026/27, Cayarga, un retrato, veinte filas, seis botones directos de mejoras/consumibles y sesenta rutas de arte. No hubo prueba visual de navegador: acceso a `127.0.0.1:3000` rechazado por permiso; no se debe eludir ese rechazo. Servidor de desarrollo propio iniciado en puerto 3000.

## Claude — HECHO (2026-11-19) · CPU del saque, velocidad, aviso de palo, lados (reserva liberada)

Hecho: la CPU solo salta para rematar balones claramente por encima de su cabeza y, con balones bajos, tapa desde el suelo y chuta si lo tiene delante (prueba `verifyKickoffIsNotFree`: correr recto desde el saque marca ≤ 2/20). Velocidad `200 + 34·nivel`. Sin aviso «¡AL PALO!» (se mantienen sonido, evento y logro). Lados: el usuario quiere local a la izquierda y visitante a la derecha → la UI ya no pasa `humanOnRight` (la opción sigue en el motor, sin uso).

## Claude — HECHO (2026-11-19) · física del original (reserva liberada)

`engine.ts` (rebote, progresión de carrera/salto, chut físico con la bota, rampas de esquina, opción `humanOnRight`), `types.ts`, sus pruebas y el marcador/arranque de partido en `FootballHeadsGame.tsx`. Hecho: rebote del balón 0,6; carrera `270 + 46·nivel` y salto `500 + 45·nivel`; chut físico (`leg()`/`collideLeg()`: pierna-paleta con bisagra bajo la cabeza, rebote 1, la tecla solo inicia el giro; `tryKick` eliminado); rampas `CORNER_RAMPS` en las esquinas superiores; opción `humanOnRight` (activa en temporada y amistoso contra CPU; en 2 jugadores J1 sigue a la izquierda) con marcador en orden de campo. Pruebas en `verifyReferencePhysics`.

## Claude — HECHO (2026-11-19) · tamaños de cabezas, balón y porterías (reserva liberada)

`engine.ts` (radios, alturas de portería, alcance de chut, dibujo de cuerpo/bota) y sus pruebas. Proporciones tomadas del SWF de referencia que aportó el usuario (solo medidas, sin copiar código ni arte). Hecho: constantes `HEAD_R 26 / HEAD_BIG 39 / HEAD_SMALL 14`, `BALL_R 13 / 23 / 8`, `GOAL_TOP 368` (pequeña de pago 398, efectos ±45) en `engine.ts`; alcance de chut, cuerpo y bota proporcionales; pruebas actualizadas. Medidas y física del original en `docs/football-heads-referencia-original.md`.

Archivo vivo para que dos agentes trabajen a la vez sin pisarse. Antes de editar un archivo de la lista del otro, déjalo anotado aquí.

## Claude — HECHO: compras en la pantalla general (2026-11-19, 21:20) · reserva liberada

El cambio de abajo quedó a medias y no compilaba (`FootballHeadsGame.tsx` pasaba `onUpgrade`/`onItem`, `SeasonHub.tsx` aún esperaba `onShop`). El usuario se lo ha pedido también a Claude, que completa `SeasonHub.tsx` (mejoras y consumibles con precio y botón en el panel del jugador, sin botón de tienda) y retira el `ShopPanel.tsx` sin uso. Hecho: en `SeasonHub.tsx` cada mejora y cada consumible tiene un botón «+ precio» en el panel del jugador (props `onUpgrade`/`onItem`, ya no existe `onShop` ni el botón «Mejorar jugador»), con la nota de cartera por jugador debajo. Ajustes de espacio al final de `season-hub.module.css` (panel con desplazamiento de seguridad, retrato algo más bajo, se oculta la frase del arquetipo). Eliminado `ShopPanel.tsx`. `tsc`, `lint` y las 4 suites en verde.

## Codex — corrección directa del usuario: mejoras en pantalla general (2026-11-19)

El usuario no quiere tienda ni ventana de compra. Codex mueve las cuatro mejoras y los dos consumibles directamente al panel del jugador de `SeasonHub.tsx`, con precio y botón junto a cada habilidad. Se elimina el diálogo `SeasonShopDialog` de la UI y su estado. Se mantienen economía, niveles, inventario y carteras por jugador. También se actualizan las referencias visibles a «tienda» en la ayuda y el texto del logro Cabezón (solo descripción en `achievements.ts`).

## Codex — rediseño solicitado directamente por el usuario, entregado (2026-11-19)

- Inicio con cinco acciones: Continuar temporada, Nueva temporada, Cómo se juega, Logros y Amistoso. CPU / 2 jugadores locales se elige dentro de Amistoso.
- Temporada en una sola pantalla con el mismo estadio de fondo que el inicio: jugador único seleccionable con flechas y habilidades debajo a la izquierda, próximo partido y botón Jugar partido en el centro, clasificación a la derecha.
- Archivos modificados por Codex: `MainMenu.tsx`, `menu.module.css`, el fondo compartido nuevo, `SeasonHub.tsx`/estilos nuevos y la integración en `FootballHeadsGame.tsx`/CSS. La tienda sigue disponible desde las habilidades sin ocupar la pantalla principal. Se conservan motor, guardados, mejoras por jugador, VAR y playoff de Claude. Reserva liberada tras la entrega.
- Entregado: `StadiumBackdrop.tsx`/`stadium.module.css`, `SeasonHub.tsx`/`season-hub.module.css` y `SeasonShopDialog.tsx`. La tienda y las consultas de palmarés/playoff se abren en diálogos nativos y devuelven el foco al cerrar. Flechas de selección visibles y uso de teclas izquierda/derecha al enfocar el selector. Sin cambios en la lógica de temporada o motor.
- Validado en navegador de pruebas aislado: cinco acciones; 20 filas y un retrato en escritorio, incluidas 1024 × 768; móvil/tableta sin recortar controles; compra y carteras individuales; cancelar/confirmar nueva temporada; grupo II inicial; sorteo y retorno; CPU / dos locales; Escape y foco; palmarés y resultados reales del playoff. Partido completo de 30 s: vuelve al hub con jornada 2, jugador conservado, monedas y clasificación actualizadas. `lint`, `typecheck`, cuatro suites y `build`: salida 0.
- Capturas actuales en `artifacts/football-heads-home-redesign.png`, `football-heads-season-hub.png`, `football-heads-season-hub-1024.png` y `football-heads-season-after-match.png`. Plan completado en `docs/superpowers/plans/2026-11-19-football-heads-season-hub.md`.

## Responsables

| Área | Responsable | Archivos |
|---|---|---|
| Motor: objetos, campos aleatorios, eventos, marcador | **Codex** | `lib/football-heads/engine.ts`, `effects.ts`, `arenas.ts`, `input.ts` |
| UI del partido y del vestuario | **Codex** | `components/football-heads/FootballHeadsGame.tsx`, `football-heads.module.css` |
| Tienda (mejoras + consumibles) y guardado | **Claude** | `lib/football-heads/season.ts`, `scripts/verify-football-heads.ts` |
| Logros | **Claude** | `lib/football-heads/achievements.ts` (nuevo), `components/football-heads/AchievementsPanel.tsx` (nuevo), `components/football-heads/ShopPanel.tsx` (nuevo) |
| Imágenes | **Codex** | `public/juegos/football-heads/**`, `lib/football-heads/art-manifest.ts`, `docs/football-heads-codex-assets.md` |

## Contrato ya fijado en `lib/football-heads/types.ts` (Claude)

- `UpgradeId = "speed" | "backtrack" | "jump" | "power"`. En la UI: **Arrancada** (`speed`, velocidad hacia la portería rival), **Repliegue** (`backtrack`, velocidad hacia la portería propia), **Salto**, **Disparo** (`power`).
- `UpgradeLevels.backtrack` es opcional: los participantes CPU/amistoso sin él siguen compilando (tratar como 0).
- `MatchParticipant.items?: { bigHead: number; smallGoal: boolean }` — consumibles que lleva el jugador humano en temporada.
- `MatchInput.big?: boolean` — tecla **B**: gasta una carga de «Cabezón instantáneo».
- `MatchEvent` añade `{ type: "item"; side; id: "bigHead" | "smallGoal" }`.

## Hecho por Claude (para que Codex lo tenga en cuenta)

- Motor: Arrancada/Repliegue en `movePlayer`; tecla **B** gasta una carga de Cabezón (`grow` 6 s, evento `item`); `items.smallGoal` baja la portería propia a y=395 todo el partido (los objetos `biggoal`/`smallgoal` se suman encima).
- UI: el campo **ya no se elige**: siempre `randomArena(seed)` y, antes del saque, la ruleta `FieldDraw` (Volver / ¡A jugar!). Se quitó el selector del vestuario y del amistoso.
- UI: `ShopPanel` sustituye a «Campo de entrenamiento»; pestaña **Logros** (`AchievementsPanel`) y aviso «¡Logro conseguido!» arriba a la izquierda del campo; botón táctil «Cabezón ×N».
- Pruebas: `verify-football-heads.ts` (tienda y guardados antiguos), `verify-football-heads-engine.ts` (`verifyShopItems`) y nuevo `verify-football-heads-achievements.ts`, todo en `npm run verify:football-heads`.

## Ideas libres para quien las coja (anotar aquí antes de empezar)

### Codex — integración y arte entregados (2026-11-19)

- Entregadas y registradas las tres cabezas del Avilés: Cueto, Bautista y Babin. Detalle en `docs/football-heads-assets-batch-01.md`.
- Revisión de la integración del contrato nuevo en motor, entradas y UI (Arrancada/Repliegue, tecla B, consumibles y eventos). Se respetan los archivos de tienda, guardado y logros asignados a Claude.
- Entregados y registrados el balón y las dos botas (normal y vendada). Detalle y prompts en `docs/football-heads-assets-batch-02.md`.
- Revisión de foco del teclado tras usar la barra del partido y de la alternativa procedural de `HeadPortrait.tsx` mientras carga o si falla una cabeza PNG. Codex mantiene estas correcciones dentro de su UI y respeta música, estadísticas y temporadas encadenadas de Claude.

- Iconos de tienda en `public/juegos/football-heads/tienda/` (Salto, Arrancada, Repliegue, Disparo, Cabezón, Portería pequeña).
- Medallas de logros (16) en `public/juegos/football-heads/logros/{id}.png`.

## Encargo abierto para Codex · Bota (pedido por el usuario, 2026-11-19)

**Entregado por Codex:** bota normal y variante vendada en PNG con alfa real, mismas dimensiones y registro. El balón y ambas botas están registrados en el manifiesto. Véase `docs/football-heads-assets-batch-02.md`.

- Hacer `bota.png` y `bota-lesion.png` según la sección **5. Bota** de [football-heads-codex-assets.md](football-heads-codex-assets.md): más parecida a la bota clásica de los juegos de cabezas (negra, suela blanca con tacos, calcetín blanco), con diseño propio.
- El motor ya la consume (`MatchArt.boot` / `bootInjured`); solo hay que guardar los PNG y rellenar `boot` y `bootInjured` en `art-manifest.ts`.
- Los botones táctiles bajo el campo se han quitado a petición del usuario: el juego es solo con teclado.

## Claude — hecho (2026-11-19, tarde)

- **Temporadas encadenadas** (`season.ts`): `nextSeason(career)` conserva monedas, mejoras y consumibles; `history` guarda el palmarés. Botón «Siguiente temporada» en el vestuario (edición pequeña en `FootballHeadsGame.tsx`).
- **Música** (`audio.ts`): bucle sintetizado con botón ♫ propio en la barra del partido (edición pequeña en la UI).
- **Estadísticas del partido** en la tarjeta final, calculadas desde `onEvent` (sin tocar el motor).

Estado: las tres tareas están terminadas y probadas (`npm run verify:football-heads`). Detalles útiles para Codex:
- `Career` añade `season`, `carry` (con qué empezó la temporada) y `history` (palmarés). Las partidas guardadas antiguas cargan como temporada 1.
- `HeadsAudio` tiene `startMusic/stopMusic/setMusicMuted`; la música va por un bus aparte de los efectos. Preferencia en `localStorage` `rai-football-heads-music-v1`.
- La tarjeta final muestra estadísticas (`statsFrom` en el componente) a partir de `onEvent`: goles de cabeza, en propia, despejes, objetos, K.O. y palos.
- La cabecera muestra «—» como posición hasta jugar el primer partido.

### Codex — correcciones terminadas y verificadas (2026-11-19)

- Ajuste puntual en `FootballHeadsGame.tsx`: al reanudar o usar música, sonido y pantalla completa durante el partido, el teclado vuelve al campo. Se mantienen el foco nativo en los diálogos, las guardas de la ruleta y todos los cambios de Claude de esta tarde.
- `HeadPortrait.tsx` mantiene una cara procedural mientras carga la caricatura o si falla su imagen. La precarga también cubre recursos que el navegador ya había cargado antes de hidratar React; cambiar de jugador o URL reinicia la disponibilidad.
- Motor/entrada: Repliegue ausente equivale a 0; B requiere una nueva pulsación tras pausas, goles o congelación, y no gasta cargas al seguir bloqueado. La ruleta no permite abrir una salida oculta desde la barra. Los avisos de logros quedan debajo del marcador.
- Se conserva el balance de `smallGoal` de Claude: base comprada y=395; `biggoal` la lleva a 340, `smallgoal` está limitado a 405; al caducar o reiniciar tras gol vuelve a la base 395. El límite 405 hace que la suma de reducción no sea ilimitada.
- Validación final de esta tanda: `npm run lint`, `npm run typecheck`, `npm run verify:football-heads` (cuatro suites) y `npm run build`, todos con salida 0. Ruta del juego y balón/botas comprobados por HTTP 200 desde `http://localhost:3005`. No se ha repetido una prueba visual en navegador en esta tanda.

## Claude — HECHO (2026-11-19, noche) · reserva liberada

- `lib/football-heads/engine.ts`, `effects.ts`, `types.ts`: **modificador VAR** (revisión del gol, gol válido / anulado) y fase `"var"` en `MatchSnapshot`.
- `BroadcastScoreboard` en `FootballHeadsGame.tsx`: reloj de partido **0' → 90'** (prórroga 90' → 120').
- **Rediseño de menús** en archivos nuevos `components/football-heads/MainMenu.tsx` + `menu.module.css`; en `FootballHeadsGame.tsx` solo cambiará el bloque de pestañas/navegación.
- Codex puede seguir con arte (`public/**`, `art-manifest.ts`) y con el encargo de iconos de abajo.

## Encargo nuevo para Codex · Iconos de modificadores (pedido por el usuario, 2026-11-19)

Ver sección **4. Iconos de objetos** de `football-heads-codex-assets.md` (ampliada con la lista completa de 22 objetos, incluido el nuevo **VAR**).

**Codex — entregado:** los 22 PNG de `public/juegos/football-heads/objetos/` están guardados y registrados en `art-manifest.ts`. Siete verdes, seis rojos y nueve amarillos, 160 × 160 con alfa real, una generación por objeto. Entrega, vista de conjunto y prompts en `docs/football-heads-assets-batch-03.md`.

Extra opcional también entregado: `var-pantalla.png` (640 × 360), `varScreen` en manifiesto/`MatchArt`, carga desde la UI y marco gráfico en `drawVar`, con alternativa procedural. La revisión, las faltas y las decisiones del VAR quedan como están. Se respetan los menús, el reloj y las carteras por jugador de Claude.

### Resultado de la reserva de Claude (noche)

- **VAR** (objeto amarillo `var`, también en reglas clásicas: ahora 19 clásicos / 22 ampliados). Abre 25 s; el siguiente gol pasa por la fase `"var"`: 2,6 s «REVISANDO…» y 1,6 s de decisión. Se **anula** si el equipo que marca hizo falta en los 2,5 s anteriores (choque fuerte contra el rival o caer sobre su cabeza, `lastFoul` en `separatePlayers`). El gol anulado no cuenta ni emite `goal`; siempre se emite `{ type: "var", side, valid }`. Logro nuevo «Revisado y válido».
- **Reloj 0'→90'**: `MatchSnapshot.minute` (90'→120' en prórroga, 120'+ en gol de oro); el marcador lo muestra con apóstrofo.
- **Insignias**: si no hay PNG, el motor dibuja un estallido verde/rojo/amarillo; con PNG (160×160, insignia completa) lo pinta entero a 56 px. Encargo en la sección 4 del documento de arte.
- **Menús**: portada nueva `MainMenu.tsx` + `menu.module.css` (estadio en CSS, logo, cabezas, botonera y pegatinas). Pestaña «Menú» en las demás pantallas.
- **Marco único**: todo el juego vive en un rectángulo fijo (`.root` + `.screen`, `rootMenu`, `rootMatch` al final de `football-heads.module.css`). Las pantallas largas se desplazan dentro; el partido ocupa el marco entero.

## Claude — HECHO (2026-11-19) · progreso por jugador (reserva liberada)

- `season.ts`: cada uno de los 3 jugadores tiene su cartera, mejoras y consumibles (`Career.progress`). Las recompensas se suman a los tres; gastar solo descuenta al que compra. `coins`/`upgrades`/`items` siguen existiendo como espejo del jugador elegido.
- UI: selector de jugador con su cartera y nivel, y tienda «de» ese jugador (`ShopPanel.tsx` y bloque «Tu protagonista» en `FootballHeadsGame.tsx`).

### Codex — integración de insignias en ayuda entregada (2026-11-19)

- Cambio aislado en la leyenda de objetos de `FootballHeadsGame.tsx` y sus estilos: usar solo PNG registrados en `FOOTBALL_HEADS_ART.pickups`, conservando la insignia de texto mientras carga o si falla. Se respetan el menú, el VAR y el progreso por jugador de Claude.

Resultado: `Career.progress[playerId]` = `{ coins, upgrades, items, itemsBought }` de cada jugador. Las recompensas se pagan a los tres (`credit`), las compras solo al elegido; `selectCareerPlayer` guarda la cartera del actual y carga la del nuevo; `playerProgress(career, id)` lee cualquiera. Los campos `coins/upgrades/items/itemsBought` de primer nivel siguen siendo el espejo del jugador elegido, así que el motor y la UI no cambian. `SeasonCarry` ahora es por jugador (`{ players }`); las partidas con cartera compartida se migran dando a los tres la cartera y las mejoras del equipo.

Validación final del lote 03 por Codex: catálogo/manifiesto/archivos coinciden (22); alfa, resolución y márgenes comprobados; los 23 PNG y la ruta del juego responden HTTP 200. `lint`, `typecheck`, las cuatro suites de `verify:football-heads` y `build` terminan con salida 0. Ayuda y documentación actualizadas para reflejar las carteras individuales, los 19 objetos clásicos / 22 ampliados y el reloj 0'–90'.

## Codex — adaptación directa del SWF original EN CURSO (2026-11-21)

Solicitud actual del usuario: «Pues adaptalo y el campo tambien arreglalo». Reservados nuevos scripts/football-heads-original/, lib/football-heads/original-runtime.ts, public/vendor/ruffle/0.8.0/, public/juegos/football-heads/original/ e integración puntual en FootballHeadsGame.tsx/CSS. No tocaré engine.ts, season.ts o SeasonHub. Plan: docs/superpowers/plans/2026-11-21-original-football.md. Se reutiliza el partido original mediante Ruffle local y puente, conservando liga, retratos y progreso ya creados.

## Codex — integración del SWF original y campo entregada técnicamente (2026-11-22)

- FootballHeadsGame usa OriginalFootballEngine/Ruffle 0.8.0 local y la copia parcheada de 3992.swf. Campo original 800 × 480 (se retira la barra inferior de enlaces), marcador RFEF alineado al rectángulo y nueve sorteos de obstáculos reales. Se conservan la temporada, el hub y los guardados existentes. No modifiqué engine.ts/season.ts/SeasonHub.
- Puente con CPU/local, niveles 0–5, consumibles, ilustraciones PNG y retratos genéricos, controles, pausa/audio, resultados únicos, prórroga y gol de oro. Extras integrados: VAR, superdisparos, gravedad lunar, supercarga y fantasma. Corregidos carga de versión Ruffle con sufijo de fecha, orientación de cabezas, carteras/resultados duplicados, callbacks de reinicio obsoletos y telemetría del logro de despeje.
- Scripts reproducibles en scripts/football-heads-original/; documentación docs/football-heads-original-adaptado.md. Se añadieron el runtime/adaptador, su verificación a npm run verify:football-heads y exclusión ESLint de código externo vendorizado. Sin dependencias npm nuevas.
- Compilación AS3 real correcta. Verificación binaria: 1.203 bloques visuales/audio/líneas de tiempo, 85 clases Box2D y 742 métodos sin cambios. lint/typecheck/cinco suites/build correctos. Página, SWF, JS y WASM responden HTTP 200 en http://127.0.0.1:3000/juegos/football-heads. Proceso propio registrado en artifacts/football-heads-preview-server.json.
- Límite pendiente: no se ha probado una partida visual completa del SWF, porque el navegador rechazó anteriormente el origen local. La pregunta de autorización sigue sin respuesta explícita. No se ha intentado eludir ese bloqueo. La conservación binaria y las pruebas del protocolo no prueban la ejecución de extremo a extremo.
- Reserva de edición liberada; versión revisable. No publicar ni atribuir pruebas visuales que aún no se han realizado.

## Codex — corrección de fidelidad tras reporte del usuario (2026-11-22)

El usuario indicó que no funcionaba bien y pidió copiar gameplay, bonificadores, cabeza+bota, efectos y campos. No se considera validada una partida solo por compilar.

- Causas verificadas y corregidas: retratos en la capa superior que tapaban hielo/KO/velocidad/bota; animaciones nativas scoreMC/Counter/goalWords ocultas; amistosos con nivel 2 en lugar del 0 original; VAR añadido al clásico; solo nueve de los veinte campos disponibles; portería comprada que cancelaba inmediatamente el bonificador de portería grande.
- Clásico: 18 objetos nativos sin lógica extra. Ampliado conserva 22. Prueba del método real de spawn falló antes y pasa después. Cabezas cuadradas 44 × 44 en la capa nativa; botas y efectos por encima. Restaurados avisos/cuenta atrás/goles nativos. La ayuda y el menú usan iconos/bota extraídos del SWF; se quitó el torso inventado del selector.
- Los veinte campos (54 piezas físicas) se obtienen de DefineSprite499, con las coerciones int/uint originales, y participan en el sorteo. Se mantienen los nueve IDs anteriores para compatibilidad. No se cambió season.ts.
- FFDec compila; conservación binaria, lint, typecheck, seis suites y build pasan. Vista previa propia reiniciada; página/SWF/PNG nuevos responden HTTP 200. Scripts y evidencia bajo scripts/football-heads-original y artifacts/original-football.
- Usuario AUTORIZÓ expresamente probar navegador. Se intentó una vez abrir 127.0.0.1:3000; CUA rechazó por un permiso guardado o política gestionada. Se informó y no se probó otro navegador/CDP/emulador para eludirlo. Se ha solicitado que retire el bloqueo; la partida visual comparada sigue PENDIENTE, no se declara resuelta. El permiso por chat ya existe: no volver a pedir el mismo sí.

## Codex — atasco en instrucciones internas corregido en arranque (2026-11-22)

Captura del usuario: instrucciones inglesas del SWF, retratos en (0,0), reloj 90’ sin campo. La integración anterior resolvía ready al registrar callbacks, sin confirmar frame23/initLevel. Se reproducía en la prueba del protocolo: onReady se disparaba antes de crear el campo.

- raiStart prepara y deja pendiente el partido; la transición numérica al fotograma23 se ejecuta en el siguiente ENTER_FRAME. Cabezas y reloj solo se preparan con assets de juego. El SWF emite started tras initLevel y comprobar los cuerpos; JS espera started (frame23, 800×480, timeLeft>0), mantiene el timeout y descarta resultados/actualizaciones previos. Ya no se informa 90’ a partir del reloj sin inicializar.
- El antiguo mb_intro_9.frame41 deja de ejecutar root.play; la navegación del clip retirado no puede reanudar instrucciones. Ruffle permite fases de construcción y framescripts de huérfanos durante goto, de modo que el callback no debe mover la línea de tiempo y declarar listo a la vez. El origen exacto de cada reentrada visual no se ha probado en navegador.
- Nuevas regresiones vieron rojo antes/verde después: arranque diferido, confirmación tras física, actualización prematura de90’ ignorada, started erróneo de frame4 rechazado, timeout sin started, pausa antes del campo y navegación única. FFDec+conservación nativa+lint+tipos+siete verificaciones+Next build correctos. Vista previa propia reiniciada.
- No se ha intentado evadir el bloqueo guardado del navegador. La captura del usuario sí reproduce el problema concreto; la prueba visual completa sigue pendiente. No pedirle de nuevo autorización ya concedida.

## Codex — orientación, HUD y menús de retransmisión (2026-11-22)

Solicitud: cabeza al revés, mejor resultado final, GOL en castellano, explicación de supertiro, marcador central/barras superiores y menús al estilo del marcador; pregunta sobre ajustes originales.

- bridge.as.inc normaliza escala absoluta del retrato y rotation0; conserva orientación hacia el rival/reflejo global y tamaños de grow/shrink. Regresión del método real vio rojo y ahora pasa120casos. patch-main traduce Goal to a GOL DE; avisos/cuenta atrás bajan bajo el HUD.
- HUD React en una cuadrícula superior: barra local esquina izquierda, marcador en centro, barra visitante esquina derecha; porcentajes/LISTO/teclas, ayuda y estado accesible. Se eliminan barras inferiores sobre la portería. Restricciones de anchura revisadas280–1440; no sustituyen un render real.
- MatchResultPanel.tsx y match-result.module.css nuevos, integrados sin overlayCard estrecho: escudos, resultado, desenlace, estadísticas, recompensa, revancha/regreso, foco inicial, Tab y Escape. Sin cambios en guardados/pagos.
- menu.module.css, season-hub.module.css, stadium.module.css y estilos comunes adoptan negro/carbón, plata, blanco y rojo RFEF. Permanecen los cinco botones, el hub de una pantalla y las mejoras en línea. Sin tienda nueva.
- Ayuda explica el supertiro solo en Arcade ampliado: contactos/tiempo/supercarga cargan; cerca y delante, C/Shift; J1Q/Shiftizq,J2−/Shiftdcho. Se vacía al disparar. La HUD muestra la tecla y LISTO.
- Respuesta verificada en el AS3 original: liga60s sin selector de dificultad; AIporrival/jornada. Local original cronometrado/primeroasiete/goldeoro. Los selectores30/60/90+Fácil/Normal/Difícil son añadidos y no se han eliminado sin petición.
- Compilación AS3, conservación nativa, tipos, ESLint y ocho verificaciones correctas; build Next correcto. Vista previa se actualiza con el build final. CUA no pudo enlazar la pestaña abierta comunicada por el contexto (Tab not found); no se abrió otro navegador para eludir el bloqueo guardado previo. No hay prueba visual nueva.
Vista previa final de esta entrega reiniciada y comprobada: página/SWF HTTP 200. Build final (incluido redondeo de la barra para reservar 100% al estado LISTO) correcto.

## Codex — carrera de tres divisiones EN CURSO (2026-11-22)

Usuario pide tildes completas, ascensos a Segunda/Primera, descensos limitados por Primera Federación, mejoras a0cada campaña, carrera60s/clásico/CPUautomática y colores por división. Plan: docs/superpowers/plans/2026-11-22-heads-three-divisions.md. Codex reserva season.ts/verificaciones de carrera, nuevos datos superiores/divisions.ts, integración de FootballHeadsGame/SeasonHub/MainMenu/MatchResultPanel, variables de tema CSS y escritura nativa del aviso de gol. Se mantienen las fotos/PNGs del GrupoI y el gameplay original. Datos superiores oficiales2026/27 encontrados sin solapamientos con los40clubes del usuario. No publicar ni eliminar guardados antiguos.

## Codex — tres divisiones y tildes integradas (2026-11-22)

- 82 clubes únicos: Primera20/38jornadas, Segunda22/42, Federación40/38 en dos grupos. Ascensos directos y playoffs, tres descensos de Primera y cuatro de Segunda; Federación es el suelo. La asignación persistente intercambia todos los clubes conservando los tamaños, también en ligas simuladas. Las partidas anteriores conservan su campaña en curso.
- Al pasar a la siguiente campaña se reinician las cuatro mejoras de los tres jugadores; se conservan monedas, consumibles e historial. Se corrigió además el guardado cerca del límite de100.000monedas, con regresión antes/tras la corrección. Los botones de compra se desactivan con la campaña terminada para evitar gastos previos al reinicio.
- Carrera usa60s,clásico,CPUautomática por división y posición del rival. Los selectores permanecen en amistosos. La división actual determina tabla, jornadas, cierre, historial y tema rojo/azul/dorado de portada/vestuario/resultado/marcador, incluidos hover y distintivos. Los clubes superiores tienen3jugadores genéricos cada uno; las60ilustraciones aportadas de GrupoI se mantienen.
- La fuente incrustada del texto nativo de gol carecía de vocales acentuadas. El campo usa ahora fuente de dispositivo con Unicode, formato y filtros conservados. Nueve nombres con tildes/diéresis/ñ pasan la regresión. SWF público recompilado; SHA256 56743f8829d0bbe4c9bb2157cc03b002b9cbb52082fcd26930cf6b13ff316df5.
- Verificación final: lint,tipos,once suites y build con salida0. FFDec compila; conservación nativa:1.203bloques,85clases y742métodos Box2D. Dos revisiones independientes sin bloqueos restantes. Documentación actualizada. Vista propia reiniciada y página/SWF/escudo nuevo disponibles HTTP200.
- No hubo nueva prueba visual de navegador: continúa la limitación de acceso guardada y no se intentó eludirla. La comprobación HTTP de disponibilidad no prueba una partida visual. Reserva liberada; cambios listos para que el usuario los pruebe localmente.

## Codex — acceso temporal del Avilés en divisiones superiores (2026-11-23)

Petición: poder ver al equipo ya en Segunda o Primera. `?prueba=segunda` y `?prueba=primera` abren directamente el vestuario del Avilés en una carrera temporal de esa división. La asignación intercambia un club con su grupo de Federación, conserva las82identidades y los tamaños20/22/20/20 y usa el calendario, dificultad y tema reales del modo carrera. La cabecera permite alternar las pruebas o volver al guardado normal; Nueva temporada reinicia la prueba elegida.

No carga ni escribe carrera o logros normales y tampoco guarda cambios de ajustes; todo el progreso de prueba vive en memoria. La clave React por modo remonta al cambiar de enlace o volver al juego normal. Parser estricto del parámetro, sin mutación de los datos de clubes. Archivos: division-preview.ts, verificación específica, page.tsx, integración FootballHeadsGame y CSS de aviso. No se cambian motor nativo, física ni reglas de temporada.

Verificación: lint,tipos,pruebas de preview y tres divisiones,build con salida0; revisión independiente de todos los caminos de guardado sin hallazgos. La vista propia se arranca con el nuevo build. No hay nueva prueba visual de navegador.

## Codex — diseño LaLiga y cabeza del espontáneo EN CURSO (2026-11-23)

Usuario aporta marcadores de Segunda/Primera y foto para la cabeza extra del partido. Reservados: SeasonHub.tsx para retirar arquetipo; BroadcastScoreboard/FootballHeadsGame y CSS de marcadores/menús, DivisionBadge y paletas; puente AS3, DTO runtime y sprite nuevo del espontáneo. Se identificó `StreakerHead` como cabeza extra, no jugador: se conserva su física nativa. Logo fuente: Downloads/LL_RGB_v_monocromatic_negativo.png. Plan: docs/superpowers/plans/2026-11-23-heads-laliga-broadcast.md. No tocar season.ts, guardados ni los retratos de jugadores.

## Codex — diseño LaLiga y espontáneo integrado (2026-11-23)

- Retirados arquetipo, descripción y claseCSS de SeasonHub. Habilidades/selector intactos.
- Nueva LaLigaScoreboard: logo/reloj, escudos y goles apilados. Segunda turquesa/navy/blanco; Primera rojo/navy/blanco; logoPNG exacto descargado por el usuario. Menús/vestuario/resultado con bloques planos de esas paletas. RFEF mantiene su marcador y estilo. Clockmm:ss derivado del tiempo nativo sin cambiar física/reloj.
- Nuevo PNG generado con image_gen a partir de la foto aportada, transparente e inspeccionado. Integrado en StreakerHead con alfa-crop40×40, fallback nativo, capas/estado vivo/dispose protegidos y radio/recorrido/bote sin cambios. Procedencia/prompt y hashes en docs/football-heads-visitor-head.md.
- El SWF original ya no está en Descargas. Recompilado MainTimeline desde AS3 original cacheado contra la versión pública previamente validada56743f88…; no se modificó la restricción de hash del script original. Verificación previa a publicar:1.203bloques,85clases y742métodos Box2D intactos. SWF nuevo bd365404cc2fe9b920aaa6aab93bea167dd09f2ec7baef3821c8353ff7366797.
- Revisión detectó solapamiento del marcador mínimo60px con los avisos en campos pequeños; corregido con escala proporcional de tamaños/tipos. Verificados1321anchos280–1600 y revisión independiente sin bloqueos. Lint,tipos,13verificaciones y build final pasan. Vista propia reiniciada. No hay nueva prueba visual de navegador; no se ha eludido el bloqueo guardado. Reservas liberadas.

## Codex — corrección de tamaño, orden temporal y posición EN CURSO (2026-11-23)

Nueva captura: scoreHTML1–0 y temporalverde0–1 cuando el humano es local. Usuario pide marcador a la izquierda, sin cuadrado oscuro del logo, espontáneo más grande y más ojeras. Reservados puenteAS3/patch-main/tests nativos para medir límites visuales y corregir orden del scoreMC; dosCSS del HUD/marcador para alineación/transparencia; nueva revisión del sprite con image_gen y DTO de su ruta. No tocar goles reales, física, temporada ni guardados. Plan: docs/superpowers/plans/2026-11-23-heads-overlay-corrections.md.

## Codex — correcciones tras captura entregadas (2026-11-23)

- StreakerHead: DefineSprite138/DefineShape137 mide51×48 y se ancla(-25,-27); el dibujo anterior40×40 era el diámetro físico por error. Se ajusta al getBounds local del clip nativo; círculo r20 y movimiento intactos. Nueva versiónTebas con ojeras editada mediante image_gen, transparente; ruta visitor-bald-beard-v2.png, SHA153879fce1a00559241c93a5af02a814efa78fde4a9d047b50b5e6cc1ff69865. PNG anterior conservado.
- Temporalverde: scoreMC.displaySelf escribía orden físico antes del espejo, mientras el texto se contrarreflejaba para poder leerse. raiSyncRoundScore corrige sus dígitos al reset de ronda, sin tocar goles y sin reemplazar mensajes de objetos. Regresión RED→GREEN, ambos reflejos y resultados intactos.
- Todos los marcadores arriba a la izquierda; medidores en columnas central y derecha. Fondo negro eliminado de board/brand: el PNG siempre fue transparente. Se conserva solo una sombra de silueta del logo. PostCSS y2642casos geométricos pasan.
- Recompilado puente con AS3 original cacheado y contenedor validado bd365404…; conservación de1203bloques/85clases/742métodos antes de publicar. SWF nuevo34ddbf3001f942d9da71dee77577a9d5aca37665dae1d4be7c0aa8be145c54e9. Original3992.swf sigue ausente deDescargas; no se relajó su control dehash.
- Lint,tipos,14verificaciones y build con salida0. Revisión independiente sin bloqueos. Documentos/prompt actualizados y vista propia reiniciada. Sigue pendiente la partida visual de navegador; no se intentó eludir el bloqueo guardado. Reservas liberadas.

## Codex — gol, VAR y cabecera del resultado EN CURSO (2026-11-23)

Usuario señala captura de cabecera blanca del resultado con bloque oscuro del logo: reserva match-result.module.css para corregir esecontexto. Solicita celebración literal «¡Goooooool!» y ventana VAR negra minimalista con badgeVAR, DECISIÓN y GOLANULADO amarillo, todoencastellano. Reservados patch-main.py/bridgegoalwriter/verify-goal-label y línea de anuncioCanvas; extras.as.inc/nuevo test delpanelVAR. No cambiar reglasVAR, goles reales, física ni guardados. Plan docs/superpowers/plans/2026-11-23-heads-goal-var-result-logo.md.

## Codex — gol, VAR y cabecera del resultado integrados (2026-11-23)

- La captura correspondía a otra regla del logo, en el header blanco de MatchResultPanel. Quitados fondo y padding delimg enPrimera/Segunda y aplicado filtro de silueta oscura para contrastar sobreblanco; alphaPNG y RFEF preservados.
- Tras marcar, escritor nativo y anuncio usan «¡Goooooool!» sin nombre de club. Canvas anterior también. Regresión de literal y fuenteUnicode vio rojo antes y verde después.
- PanelVAR AS3 negro350×180, badge blanco, títulos REVISIÓN/DECISIÓN y mensaje amarillo en castellano. Tiempos78/126,pausa,reflejo,golúnicoyanulación preservados. Limpieza explícita de panel y referencias al cerrar/destroy. verify-var-panel.mjs15ªsuite recorre16combinaciones y clásico/limpieza.
- Retirada la capaHTMLde texto gigante que tapaba la tarjeta; estadoaria-liveconservadoensr-only, confirmadoenCSScompilado. Revisión independiente sin bloqueos. Lint,tipos,15suites ybuildpasan.
- SWFrecompilado desdeAS3cacheado contra34ddbf30…; conservación de1203bloques/85clases/742métodos antes de publicar. Nuevohash73e5e9fcd8ec19031b6c2cdbbe39077be568bf92dc9069f16a501de44274ae10. Original3992.swf sigueausente, evidenciacontraúltimaversiónvalidada. Vista propia actualizada. No se ha realizado nueva partida visual ni eludido el bloqueo del navegador. Reservas liberadas.

## Codex — Santamaria y logo RAI HEADS EN CURSO (2026-11-24)

Usuario aporta tres fotos de Santamaria y pide mejorar su cabeza y usarla en la marca del juego. Reservados: PNG versión2/head-3, ruta art-manifest, logo SVG autocontenido con ese PNG exacto, MainMenu/menuCSS, icono app/juegos/layout y cabecera secundaria FootballHeadsGame. No tocar ID, progreso, club, temporada, física ni SWF. El mapa actual identifica correctamente Santamaria como real-aviles-industrial-2627-head-3. Se conservan los otros59retratos y el PNG previo. Plan docs/superpowers/plans/2026-11-24-santamaria-head-brand.md.

## Codex — Santamaria y logo integrados (2026-11-24)

- Nuevo spritePNGv2a partir de las3fotos medianteimage_gen, con pelo muy corto/barba/rasgos revisados y transparencia. MantieneIDhead-3y guardados. SHA6f1419a1de67cba2a0510ecc99e9a402fd79bb746cc3a026a6ccf1c44bafa0d6. Original PNG conservado; otros59retratos intactos. Nueva rutaart-manifestconsumida por menú y cargador nativo.
- SVGRAIHEADScon el PNG exacto embebido, wordmarkazul/blanco, bordesnavy y acento granate, fondo transparente. AplicadoMainMenu/cabecerasecundaria; selectorJuegosusa cabeza. Builder scripts/build-football-heads-logo.mjs --bounds=184,102,881,1093. Decodificación/hash confirmó identidad de píxeles entrelogo ysprite. Render PNG inspeccionado. Cincoaccionesy3temas conservados.
- Hallazgo durante integración: ruido alfa1invisible delPNG ampliaba el recorte y habría hecho la cara pequeña. Se añadió helper deencuadre alfa>=128con fallbacktranslúcido para ambos cargadores, sin cambiar píxeles, tamaños44/51×48,colliders o física. Nueva regresión antes/después y sprites antiguos verificados.
- Esa corrección visual requirió recompilar el puente: contraSWFvalidado73e5e9fc…conAS3originalcacheado, porque3992.swf sigueausente. Conservados1203bloques/85clases/742métodos. SWF nuevo6a2e09022c87a9a800d328a50ba9192d242c9ca2f4d87ecf50ff7ecfcb9558e6.
- Revisión independiente sin hallazgos. Lint,tipos,16suitesybuildpasan. El helperSSRdeinspección se conserva como.txtpara no incluirlo en lintdeproducto. Documentación/prompt/hashes en docs/football-heads-santamaria-brand.md. Vista propia arrancada con nuevo build. No hay partida visual de navegador ni elusión del bloqueo previo. Reservas liberadas.

## Codex — etiqueta del icono y selector por liga EN CURSO (2026-11-24)

Etiqueta RAI HEADS bajo la cabeza del selector general implementada solo en app/juegos/layout.tsx (80×56, imagen32px + texto10px). Lint/tipos/build y revisión focal pasan. Antes de actualizar vista, el usuario añade selector tipo FIFA: España/ligas/equipos con flechas según fila. Se reservan nuevo club-selection.ts/test, TeamSelector.tsx/CSS y FootballHeadsGame/CSS para nueva temporada y amistosos; sin tocar datos de temporada, física o guardados. Plan docs/superpowers/plans/2026-11-24-fifa-club-selector.md.

## Codex — selector por liga y rótulo del icono integrados (2026-11-24)

- SelectorJuegos: cabezaSantamaria más textoRAIHEADS debajo, azul/rojo, enmismo botón80×56con nombreaccesible/activo preservados.
- TeamSelector reutilizable: España(countryreadonly),Primera/Segunda/FederaciónG1/G2, grandesescudos, liga/equipo conarrowsclick y teclas. ↑↓cambiafoco;←→opera fila, loop y memoria porliga. Variantecompacta para dosladosamistoso, IDsaccesibles únicos y fallbackShield.
- Modelo club-selection.ts usa asignación inicial en nueva temporada y membresía vigente en amistoso para respetar ascensos/descensos.82clubes sin duplicar; construcción no modifica catálogos/carrera. Cambio de equipo amistoso reinicia índice jugador0comoantes. Temporada no guarda hastaCrear; cancelar/Escapemantieneprogreso. Foco/trampaTabadaptados y diálogo conaltura limitada/scroll.
- Regresión de modeloRED→GREEN; SSR8variantes y teclado/callbacks/foco/memoria/catálogovacío/unicovalidados. Evidencia artifacts/football-heads-team-selector/verify-ui.cjs.txt. Revisión independiente sinhallazgos. Lint,tipos,17suitesybuildfinalpasan.
- No cambios en datos, reglas, SWF o física. Vista propia actualizada con ambos pedidos. No hay prueba visual en navegador ni elusión del bloqueo previo. Reservas liberadas.

## Codex — recuadro del escudo transparente (2026-11-24)

Petición explícita de quitar las tres propiedades desactivadas en DevTools: background, border y box-shadow de TeamSelector. Eliminadas solo esas declaraciones de `.crest` en team-selector.module.css; se conservan tamaño, padding, centrado y radios, incluida variante compacta. Build con salida0 y vista propia actualizada. Sin cambios de datos o comportamiento.

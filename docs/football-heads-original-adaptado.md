# Football Championship original dentro de RAI Heads

La petición del usuario es adaptar su `3992.swf` y recuperar el campo del original. La pantalla de partido usa ahora el SWF con Ruffle 0.8.0 local. La carrera sigue en React y reúne 82 clubes en tres divisiones: Primera Federación (dos grupos de veinte), Segunda (22) y Primera (20). Cada club tiene tres jugadores elegibles, mejoras individuales y guardado local.

El original entregado tiene SHA256 `219ee4496843d45e7cf624a9187f3bda8c3e465fd1db4cb49cd6f24a1a0ec48d`. La compilación parchea su clase de documento `SPL_dist1_fla.MainTimeline` y desactiva el avance del antiguo clip de introducción. Los gráficos, sonidos y líneas de tiempo conservan los 1.203 bloques originales sin cambios; el bloque ActionScript incorpora el puente. Las 85 clases de Box2D conservan sus declaraciones y sus 742 métodos sin cambios binarios. La cadencia sigue siendo 30 fps.

El escenario original mide 800 × 540. Los últimos 60 píxeles corresponden a una barra de enlaces y controles antiguos. El archivo adaptado tiene escenario 800 × 480; el suelo permanece en y=460, las porterías en sus coordenadas originales y los obstáculos siguen sus líneas de tiempo. El contenedor mantiene la proporción 5:3, con márgenes cuando sobra espacio. El marcador y los avisos pertenecen a ese mismo rectángulo.

`lib/football-heads/original-arenas.ts` relaciona el sorteo con los veinte campos originales del campeonato. Se mantiene el equipo local a la izquierda y el visitante a la derecha. Cuando el humano es local contra la CPU se refleja la escena original y se remapean las entradas; la puntuación se transmite con sus identificadores local/visitante.

Los retratos PNG se cargan con una silueta de 44 × 44 y filtrado de píxel, en la misma capa que la cabeza original. Los efectos de hielo, aturdimiento, velocidad y bota permanecen por encima. Las dimensiones usadas por la física y las comprobaciones de salto conservan sus valores nativos. La selección del menú usa cabeza y bota original, sin el torso inventado de la primera versión.

Las imágenes generadas pueden contener ruido casi transparente lejos de la cara. El encuadre busca alfa>=128 y recurre al límite no-cero si toda la imagen es translúcida, sin alterar el PNG. Así se conserva el tamaño visible de la nueva cabeza de Santamaria. Los sprites antiguos0/255mantienen sus límites y la física no cambia. La nueva marca SVG embebe el mismo PNG de Santamaria que consume el adaptador; véase [procedencia y prompt](football-heads-santamaria-brand.md).

El puente inicia un partido, recibe entradas, pausa, audio y mejoras, y entrega un único resultado a React. Omite los anuncios y el calendario inglés del menú antiguo. El menú y el guardado de temporada de la web siguen siendo los existentes. Un fallo de carga muestra Reintentar y Volver al vestuario.

El arranque tiene dos confirmaciones: `ready` registra los callbacks y permite enviar configuración; `started` solo se emite tras construir el fotograma 23, inicializar el mundo y el reloj. La transición se realiza en el siguiente `ENTER_FRAME`, fuera de la llamada de JavaScript. Antes de `started` no se aceptan marcadores ni resultados y continúa visible la carga. Esto corrige el estado de instrucciones internas con reloj a 90’ que mostró el usuario. La introducción retirada ya no puede reanudar la línea de tiempo.

El modo clásico conserva exactamente los 18 objetos originales. El ampliado añade VAR, gravedad lunar, supercarga y balón fantasma, además de superdisparos por estilo. El amistoso empieza sin mejoras, como el original. El puente aplica los niveles de las cuatro habilidades y los consumibles de temporada; los bonificadores de portería pueden alterar temporalmente la portería comprada. Se conservan los avisos y animaciones nativas de objetos, goles y cuenta atrás. La ayuda usa los 18 iconos extraídos del SWF. En las eliminatorias comunica resultados tras la prórroga o el gol de oro cuando corresponda. Los jugadores sin PNG usan un retrato vectorial con su apariencia del menú.

## Carrera entre divisiones

Primera Federación conserva 38 jornadas por grupo: asciende directamente el campeón de cada uno y los puestos 2.º–5.º disputan un playoff que concede otros dos ascensos. Segunda tiene 42 jornadas: ascienden los dos primeros y un tercero sale del playoff entre los puestos 3.º–6.º; descienden los cuatro últimos. Primera tiene 38 jornadas, título para el primero y descenso para los tres últimos. No se puede descender por debajo de Primera Federación.

Los playoffs tienen semifinales y finales a doble partido. Al continuar la campaña se intercambian los clubes ascendidos y descendidos, también en las divisiones simuladas, manteniendo los tamaños de las ligas y la identidad del club y de sus tres jugadores. La carrera siempre usa 60 segundos, reglas clásicas y CPU automática según división, puesto del rival y fase del calendario. No muestra selectores de duración, dificultad ni Arcade ampliado. En Amistoso sí se eligen duración, reglas y dificultad de CPU, o dos jugadores en el mismo teclado.

Las mejoras se compran directamente junto a las habilidades en el vestuario, sin tienda. Al empezar la siguiente temporada se reinician a cero los niveles de las cuatro habilidades de los tres jugadores. Se conservan sus monedas, consumibles y el historial. Cargar una partida antigua no borra las mejoras de la temporada en curso ni modifica retrospectivamente su calendario.

El catálogo conserva los 40 clubes de Primera Federación indicados por el usuario. Su grupo I utiliza los 60 nombres y retratos aportados, tres por equipo; el grupo II mantiene jugadores genéricos. Los 42 clubes de Primera y Segunda tienen escudos y tres jugadores genéricos por equipo, sin atribuir esas ilustraciones a futbolistas reales.

## Interfaz de retransmisión

Primera Federación conserva negro/carbón, bordes plata y marcador horizontal. Segunda y Primera siguen los marcadores aportados: tres columnas de logo/reloj, escudos apilados y goles sobre blanco; Segunda usa turquesa y azul marino y Primera rojo y azul marino. Se utiliza el PNG oficial blanco de LaLiga recién descargado por el usuario, sobre una celda transparente. Portada, vestuario, pantallas secundarias y resultado usan los mismos bloques planos y colores. El vestuario ya no muestra el arquetipo. Todos los marcadores quedan arriba a la izquierda; las barras de supertiro, visibles en Arcade ampliado, ocupan las columnas central y derecha y muestran carga, LISTO y la tecla del jugador. El resultado tiene escudos, puntuación, estadísticas, recompensa y botones de regreso o revancha; mantiene los resultados y guardados existentes. El tanteo temporal verde se ordena tras el reflejo del campo al reiniciar cada ronda, sin alterar la puntuación real ni los mensajes de objetos.

Las imágenes importadas permanecen verticales. Se copia el tamaño absoluto de los efectos nativos, sin heredar la rotación de 180° que puede producir la matriz reflejada del dibujo original. El texto nativo de gol y el anuncio son «¡Goooooool!», sin el nombre del equipo. La cuenta atrás y el aviso de gol quedan por debajo del nuevo HUD.

El supertiro funciona solo en Arcade ampliado: la barra sube con los contactos y el tiempo, y supercarga la llena. Con la barra completa y el balón cerca y delante, se usa C/Shift en solitario; en local, J1 Q/Shift izquierdo y J2 −/Shift derecho. Su uso vacía la barra. Las ayudas de la partida y de Cómo se juega explican esta secuencia.

El espontáneo nativo `StreakerHead` tiene un nuevo PNG pixelado basado en la foto aportada, revisado después con ojeras más marcadas. El recorte alfa se ajusta a sus límites visuales nativos51×48, anclaje(-25,-27), separados del círculo físico r20. Se carga al confirmar el campo y conserva recorrido y bote. El dibujo nativo sirve de respaldo hasta la carga; se respetan las capas y se protegen callbacks tardíos tras destruir la partida. Véase [sprite y prompt actuales](football-heads-visitor-head-v2.md).

En la temporada original el tiempo era de 60 segundos y la dificultad procedía del rival y del progreso (MainTimeline.initGame/initLevel). En dos jugadores se elegía entre cronometrado, primero a siete y gol de oro. Esta adaptación fija 60 segundos y dificultad automática en carrera; los selectores manuales de 30/60/90 y Fácil/Normal/Difícil quedan en Amistoso.

El panel nativo del VAR sigue la referencia de retransmisión: rectángulo negro, insignia VAR con borde blanco, REVISIÓN / DECISIÓN en blanco y resolución amarilla en castellano. Usa fuentes de dispositivo para los acentos y conserva los fotogramas78/126, el reflejo del texto, la pausa y el crédito de un único gol confirmado. La capa HTML paralela queda solo para lectores de pantalla y no tapa la tarjeta. En la cabecera blanca del resultado, el logo de LaLiga tiene silueta oscura sin fondo cuadrado.

## Reconstrucción

Ejecutar desde la raíz, con el SWF original y Java 17 o superior y JPEXS FFDec 26.5.0:

```powershell
./scripts/football-heads-original/build.ps1 -OriginalSwf 'C:/ruta/3992.swf' -Java 'C:/ruta/java.exe' -FfdecJar 'C:/ruta/ffdec.jar'
```

El script verifica la huella del archivo de entrada, exporta la clase, aplica `patch-main.py` y los fragmentos de ActionScript, compila y recorta la cabecera del escenario. Escribe `public/juegos/football-heads/original/rai-football.swf` y su manifiesto. Las herramientas temporales de esta sesión están bajo `artifacts/original-football/toolchain`; no forman parte del sitio.

El runtime se sirve desde `public/vendor/ruffle/0.8.0`, con las licencias MIT/Apache y la integridad SHA512 del paquete oficial en `provenance.json`. La integración usa la API versionada `ruffle(1)`, rechaza navegación externa y limita las cargas a las rutas locales del juego y los escudos.

Fuentes técnicas: [Ruffle self-hosted](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/web/packages/selfhosted/README.md), [API PlayerV1](https://ruffle.rs/js-docs/master/interfaces/Player.PlayerV1.html), [reescritura de URLs en la versión usada](https://github.com/ruffle-rs/ruffle/blob/v0.8.0/web/src/navigator.rs), [JPEXS 26.5.0](https://github.com/jindrapetrik/jpexs-decompiler/releases/tag/version26.5.0), [CLI de JPEXS](https://github.com/jindrapetrik/jpexs-decompiler/wiki/Commandline-arguments).

## Validación

El adaptador tiene verificación específica de protocolo y ciclo de vida:

```powershell
npx --yes tsx scripts/verify-football-heads-original.ts
python scripts/football-heads-original/verify-native.py
npm run verify:football-heads
npm run lint
npm run typecheck
npm run build
```

Las verificaciones del motor Canvas anterior se mantienen como regresión de las reglas y funciones de temporada; por sí solas no prueban la ejecución del SWF. El usuario autorizó expresamente la comparación visual el 22 de noviembre de 2026, pero el navegador volvió a rechazar el origen local por una política o permiso guardado. La partida visual completa sigue pendiente de retirar ese bloqueo. No se ha sustituido por otro navegador ni automatización alternativa.

La suite de carrera cubre los calendarios de las tres divisiones, ascensos directos y por playoff, título de Primera, descensos y suelo de Primera Federación, intercambio sin duplicar clubes, reinicio de las mejoras de los tres jugadores y conservación de partidas antiguas. La suite de datos comprueba 82 identidades únicas y los 42 escudos de las divisiones superiores. Estas comprobaciones no equivalen a una prueba visual de la interfaz ni de una partida completa.

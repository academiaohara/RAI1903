# RAI Heads — demo jugable

Juego disponible en `/juegos/football-heads`, desde el menú Juegos. Reúne 82 clubes de 2026/27 en Primera Federación, Segunda y Primera, con tres jugadores elegibles por equipo. El partido usa el `3992.swf` entregado por el usuario mediante Ruffle local; el menú, la carrera y el guardado están en React. Los detalles del adaptador y su reconstrucción están en [Football Championship original adaptado](football-heads-original-adaptado.md).

## Partido y menús

La referencia es [Sports Heads: Football Championship en Miniplay](https://www.miniplay.com/game/sports-heads-football-championship). La versión actual ejecuta su física, campos, obstáculos y animaciones nativas mediante el SWF adaptado. El motor Canvas anterior permanece como código y pruebas de regresión; ya no describe la pantalla de partido activa.

El inicio ofrece Continuar temporada, Nueva temporada, Cómo se juega, Logros y Amistoso. El vestuario comparte fondo de estadio con el menú: a la izquierda aparece el jugador con flechas para cambiarlo y sus habilidades debajo; en el centro, el próximo partido; a la derecha, la clasificación. Las mejoras y consumibles se compran junto a las habilidades, sin tienda. Palmarés y playoff tienen ventanas de consulta.

Nueva temporada y los dos equipos del amistoso utilizan un selector por país, liga y club inspirado en FIFA, con escudo grande. España es el país del catálogo actual; se recorren Primera, Segunda y ambos grupos de Federación. ↑/↓ enfoca liga o equipo y ←/→ cambia la fila elegida; también hay botones y se recuerda el último club de cada liga. En amistosos se respeta la división vigente tras ascensos; nueva carrera usa la composición inicial. La selección de temporada queda pendiente hasta pulsar Crear temporada. El botón de Juegos muestra RAI HEADS bajo la cabeza.

Primera Federación conserva la interfaz negra y plateada con acento rojo y marcador horizontal. Segunda y Primera siguen las referencias de retransmisión aportadas: bloques planos, azul marino y blanco, con turquesa en Segunda y rojo en Primera. Sus marcadores tienen tres columnas, logo/reloj, escudos apilados y goles en blanco, con el PNG oficial de LaLiga suministrado. Todos los marcadores quedan arriba a la izquierda. El logo blanco conserva su transparencia sin un cuadrado oscuro detrás. En Arcade ampliado, las barras de supertiro ocupan el espacio superior central y derecho para dejar libres las porterías. Tras cada gol se muestra «¡Goooooool!», sin añadir el equipo. La cabecera blanca del resultado presenta el logo de LaLiga oscuro y transparente, sin cuadrado de fondo. El resultado temporal verde respeta el orden del campo reflejado. El vestuario ya no muestra la etiqueta de arquetipo.

## Carrera de tres divisiones

| División | Clubes y jornadas | Ascenso | Descenso |
| --- | --- | --- | --- |
| Primera Federación | Dos grupos de 20; 38 jornadas por grupo | Campeón de cada grupo y dos ganadores del playoff entre los puestos 2.º–5.º | No hay descenso por debajo de esta división |
| Segunda | 22 clubes; 42 jornadas | Dos primeros y ganador del playoff entre los puestos 3.º–6.º | Cuatro últimos a Primera Federación |
| Primera | 20 clubes; 38 jornadas | El primero gana el campeonato | Tres últimos a Segunda |

Los playoffs tienen semifinales y finales a doble partido. Si una vuelta termina empatada en el global, se juega la prórroga arcade; si continúa el empate, pasa el mejor clasificado de la liga. Si ambos puestos fueran iguales, decide el gol de oro.

La carrera se juega siempre contra la máquina, durante 60 segundos y con reglas clásicas. La CPU se ajusta automáticamente a la división y al puesto del rival, con un incremento en playoff. No hay selección de duración, dificultad ni Arcade ampliado al preparar un partido de temporada. Las celebraciones detienen el reloj; el reloj de retransmisión adapta ese minuto a 0'–90', y a 120' cuando hay prórroga.

Al pasar a la siguiente campaña, todas las divisiones intercambian ascendidos y descendidos, incluidos los resultados de las divisiones simuladas. Se mantienen 20 clubes en Primera, 22 en Segunda y dos grupos de 20 en Primera Federación, sin duplicar equipos. El club controlado conserva su identidad y sus tres jugadores al cambiar de categoría. Los resultados son independientes de la competición real.

Cada jugador tiene monedas, mejoras y consumibles propios. Las recompensas se pagan a los tres; una compra se descuenta solo al seleccionado. Hay cinco niveles para cada habilidad: Arrancada, Repliegue, Salto y Disparo. Los consumibles son Cabezón instantáneo y Portería pequeña.

Al iniciar la siguiente temporada se reinician a cero las mejoras de las cuatro habilidades de los tres jugadores. Se conservan sus monedas, consumibles e historial de temporadas. Cargar una partida antigua conserva las mejoras y el calendario de la campaña en curso; un ascenso histórico del motor anterior no cambia retrospectivamente una temporada ya empezada. Crear una carrera nueva reinicia el progreso.

## Amistosos y controles

Para probar al Avilés directamente en una división superior, abre `/juegos/football-heads?prueba=segunda` o `/juegos/football-heads?prueba=primera`. Entran en el vestuario de una carrera temporal, con rivales y tema de esa división. El aviso superior permite cambiar de prueba y volver a la temporada normal. Las compras, resultados, logros y ajustes de la prueba no se escriben en el guardado habitual; se reinicia al recargar. Nueva temporada reinicia la misma prueba.

Amistoso permite elegir cualquier pareja de clubes del catálogo y jugar contra la CPU o con dos jugadores en el mismo teclado. Sus opciones de 30/60/90 segundos, Clásico/Arcade ampliado y Fácil/Normal/Difícil son independientes de la carrera. Los amistosos empiezan sin mejoras y no modifican el progreso de temporada.

En solitario, ←/→ mueven, ↑ salta y Espacio chuta. P o Escape pausa. En local, J1 usa A/D/W y Espacio o S; J2 usa las flechas y ↓ o Enter. El juego requiere teclado; no hay partidas por internet.

Clásico conserva los 18 objetos originales: velocidad y salto aumentados o reducidos, hielo, porterías y cabezas grandes o pequeñas, pérdida temporal de patada, bomba, variantes del balón y espontáneo. Se activan al golpearlos con el balón. Arcade ampliado añade VAR, gravedad lunar, supercarga y balón fantasma, además del superdisparo por estilo.

La cabeza del espontáneo usa una ilustración pixelada nueva basada en la foto aportada, con fondo transparente. Se conserva el radio20, aparición, desplazamiento y bote del original; mientras carga se utiliza el dibujo nativo. La [procedencia y el prompt](football-heads-visitor-head.md) están documentados.

El VAR del modo ampliado usa una tarjeta negra, pequeña insignia VAR con borde blanco, REVISIÓN o DECISIÓN en blanco y COMPROBANDO EL GOL, GOL VÁLIDO o GOL ANULADO en amarillo. Mantiene los tiempos de revisión y el cómputo de goles. Solo la tarjeta nativa se dibuja; el anuncio HTML se conserva oculto para lectores de pantalla.

El supertiro solo existe en Arcade ampliado. La barra se carga con contactos y tiempo; supercarga la llena. Con la barra completa y el balón cerca y delante, pulsa C/Shift en solitario, Q/Shift izquierdo para J1 o −/Shift derecho para J2. Cada uso vacía la barra. Hay controles independientes de música y sonido, y pausa automática al perder el foco.

## Datos y retratos

Los 40 clubes de Primera Federación son los dos grupos de 2026/27 indicados por el usuario. El grupo I utiliza los 60 jugadores seleccionados y sus retratos pixelados, tres por club; véase el [lote 04](football-heads-assets-batch-04.md). El grupo II conserva nombres y dibujos genéricos hasta recibir sus selecciones.

La cabeza de Santamaria se revisó con las tres fotos aportadas el24de noviembre: pelo muy corto, barba recortada y rasgos más fieles. Mantiene su ID y progreso. El logo RAI HEADS utiliza ese PNG exacto dentro de un SVG transparente con wordmark azul/blanco y acento granate; aparece en portada y cabecera, y el selector de Juegos usa la cabeza. [Archivos, prompt y construcción](football-heads-santamaria-brand.md).

Los 42 clubes de Primera y Segunda tienen escudos y tres jugadores genéricos por equipo. Sus ilustraciones no representan plantillas reales verificadas. Los dorsales 1–3 de las selecciones del grupo I son provisionales porque las fotos no los incluían. El catálogo del juego no se sincroniza con el CMS de la web.

El progreso se guarda localmente en este navegador, con validación y migración de guardados anteriores, sin sincronización entre dispositivos. Volver al vestuario durante un partido lo abandona sin alterar los resultados ya guardados. Se conservan los logros y el palmarés.

## Validación

```bash
npm run dev
npm run verify:football-heads
npm run lint
npm run typecheck
npm run build
```

La suite incluye el motor de carrera, el adaptador del SWF y las regresiones del motor Canvas anterior. Comprueba calendarios completos, promociones y descensos entre las tres divisiones, playoffs, título de Primera, suelo de Primera Federación, conservación de clubes y jugadores, mejoras individuales y su reinicio, consumibles, logros y partidas antiguas. También verifica las 82 identidades del catálogo, los 42 escudos de divisiones superiores y las reglas de dificultad automática.

Las pruebas de reglas, protocolo, código y compilación no acreditan una partida visual completa. Esa comparación permanece pendiente porque el navegador rechazó el origen local por una política o permiso guardado, pese a la autorización del usuario. No se ha sustituido por otro navegador ni automatización alternativa.

# Aviso de gol, panel VAR y logo del resultado

**Petición:** la captura identifica el cuadrado oscuro en la cabecera blanca del resultado, no en el marcador del campo. Retirarlo manteniendo el logo legible. Sustituir el aviso tras marcar por el texto exacto «¡Goooooool!». El VAR debe seguir la referencia de ventana negra, pequeña insignia VAR, subtítulo blanco y decisión amarilla, en castellano.

- [x] Localizar el fondo de `.header>img` de resultados y retirarlo solo en Primera/Segunda. El PNG blanco se representa con silueta oscura sobre blanco mediante filtroCSS, manteniendo alfa y logoRFEF.
- [x] Regresión de la etiqueta literal y signos españoles; actualizar escritor nativo, anuncio y motor Canvas anterior al mismo texto sin club.
- [x] Redibujar el panel VAR en AS3 sin modificar tiempos de revisión, cómputo de goles, objetos ni reglas. Verificar decisiones, castellano, reflejo y limpieza.
- [x] Compilar SWF contra el contenedor ya validado, comprobar conservación nativa y ejecutar lint/tipos/verificaciones/build. Actualizar vista propia y documentación.

Se mantiene la restricción previa del navegador de pruebas. Las comprobaciones de código/compilación no se presentarán como una partida visual.

**Verificación:** regresión de gol RED→GREEN, panelVAR16combinaciones con decisión/resolución78/126y limpieza. Se retiró la capa HTML visible que tapaba la tarjeta nativa, manteniendo estado accesible; `.sr-only` confirmado en CSS compilado. Lint,tipos,15verificaciones y build con salida0. Revisión independiente sin bloqueos. FFDec compila y conservación nativa frente al SWF previo validado pasa; nuevo hash73e5e9fcd8ec19031b6c2cdbbe39077be568bf92dc9069f16a501de44274ae10. Vista propia reiniciada. Procedimiento y límites en docs/football-heads-var-broadcast.md.

# Correcciones de marcador y cabeza tras captura

**Petición:** agrandar la cabeza del espontáneo hasta el tamaño visual original; mover los marcadores a la izquierda; corregir el resultado temporal verde cuando el humano es local; eliminar el fondo negro que rodea el logo blanco transparente; añadir ojeras a Tebas.

**Causas a verificar:** la ilustración se escaló al diámetro físico40, que puede diferir de los límites visuales del clip nativo. El resultado temporal mantiene orden lógico de coordenadas nativas mientras el campo está reflejado. El PNG de LaLiga conserva alfa y el cuadrado proviene del fondo CSS de `.brand`/`.board`.

- [x] Medir el clip original del espontáneo y igualar su dibujo sin modificar radio, bote o recorrido.
- [x] Reproducir el resultado temporal con local/visitante/reflejo y corregir solo la representación; regresión antes y después.
- [x] Situar marcador a la izquierda y barras de supertiro en el espacio restante, sin solapamiento. Quitar el fondo de la celda del logo conservando su alfa.
- [x] Editar con image_gen las ojeras, conservar estilo/silueta/transparencia y guardar una versión nueva del PNG.
- [x] Compilar puente con el contenedor previamente validado, verificar conservación nativa y ejecutar lint/tipos/verificaciones/build. Actualizar vista propia y procedencia. Sigue pendiente la prueba visual por el bloqueo guardado del navegador.

**Resultado:** sprite nativo medido51×48 con anclaje(-25,-27), frente al40×40 usado por error. ScoreMC reordena dígitos solo al reset de ronda, después de escribir el resultado nativo y sin sobrescribir mensajes de objetos. HUD/logo verificados con PostCSS y2642casos geométricos280–1600px. Revisión independiente sin bloqueos. PNGv2 inspeccionado con alfa0 en esquinas. Lint,tipos,14verificaciones y build correctos. FFDec y conservación de1203bloques/85clases/742métodos respecto al SWF anterior correctos; vista propia reiniciada. Sprite, prompt y hashes en docs/football-heads-visitor-head-v2.md.

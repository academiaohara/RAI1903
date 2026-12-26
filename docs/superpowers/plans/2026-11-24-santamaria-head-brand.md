# Cabeza de Santamaria y logo RAI HEADS

**Petición:** mejorar la cabeza de Santamaria en el juego a partir de las tres fotos adjuntas y usar esa misma cabeza en el logo de RAI HEADS.

**Identidad y estilo:** mantener el identificador `real-aviles-industrial-2627-head-3`, su puesto y progreso. Mejorar el parecido del sprite con pelo oscuro muy corto, entradas altas, ojos marrones, barba corta y sonrisa de las fotos. La tercera imagen tiene otra persona detrás: su moño no forma parte del pelo de Santamaria. Pixel art coherente con las cabezas existentes, sin cuerpo y con transparencia.

**Marca:** usar el PNG exacto dentro de un SVG autocontenido, junto a un wordmark RAI HEADS legible, azul/blanco/azul marino y pequeño acento granate del Avilés. Fondo transparente. Integrar en portada y cabecera del juego; el icono pequeño de Juegos usa la cabeza. Conservar los cinco botones y el espacio disponible en el menú.

- [x] Generar e inspeccionar el nuevo PNG mediante image_gen; guardar versión2 y procedencia/prompt, conservar la anterior.
- [x] Actualizar solo la ruta de arte del jugador; verificar que menú y adaptador del partido usan esa misma referencia sin cambiar IDs, datos o física.
- [x] Construir el logo con el PNG exacto y tipografía vectorial, integrarlo y comprobar estructura, transparencia y tamaño responsive.
- [x] Ejecutar lint, tipos, verificaciones pertinentes y build; actualizar vista propia y documentación. No se atribuye una prueba visual de navegador mientras continúe la restricción previa.

**Encuadre:** se detectó ruido alfa1en el PNG generado, que habría reducido la cara al recortar todo el lienzo no-cero. Se usa núcleo alfa>=128con fallback de transparencia completa en ambos cargadores, sin tocar el PNG o tamaños nativos. Regresión RED→GREEN con ruido1/127, límite128, sprites0/255y translucidez. SWF recompilado y conservación nativa de1203bloques/85clases/742métodos frente a la versión anterior validada correcta.

**Verificación final:** PNG y render SVG inspeccionados; se decodificó el PNG embebido del logo y coincide byte a byte con la cabeza activa del juego. Original conservado. Logo/portadaSSR en3divisiones, cinco acciones, aliasNextImage correcto y revisión independiente sin hallazgos. Lint,tipos,16verificaciones y build con salida0. El helper SSR de inspección se archivó como texto para no tratarlo como código del producto en ESLint. Vista propia iniciada con el build final. Prompt, archivos y hashes en docs/football-heads-santamaria-brand.md.

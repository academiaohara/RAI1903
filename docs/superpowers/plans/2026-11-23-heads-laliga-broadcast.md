# Marcadores de LaLiga y cabeza del espontáneo

**Petición:** eliminar la etiqueta de arquetipo del vestuario; crear una cabeza pixelada basada en la foto adjunta para la cabeza extra que rebota; reproducir la estructura de los marcadores de Segunda y Primera aportados y trasladar sus colores a los menús. Usar el PNG oficial de LaLiga recién descargado.

**Diseño:** Federación conserva su marcador horizontal. Las otras divisiones usan tres columnas: logo/reloj, dos escudos apilados y dos resultados sobre blanco. Segunda combina turquesa y azul muy oscuro; Primera combina rojo y azul muy oscuro. Se conservan las barras de supertiro en las esquinas, el orden local/visitante y los nombres accesibles. Portada, vestuario y resultado comparten la paleta y el logo de su división.

**Integración:** la cabeza extra se ha identificado en el AS3 original como `StreakerHead`, activada por `PU_Streaker_Neu`. Solo cambia su dibujo: círculo físico de radio20, aparición, desplazamiento y bote permanecen nativos. El PNG nuevo se carga desde el mismo origen y el original sirve de respaldo hasta que termine; no debe reaparecer tras destruir la partida. Se conservan las sesenta cabezas de jugadores.

- [x] Quitar texto y estilo de arquetipo de SeasonHub, manteniendo habilidades y selector.
- [x] Generar sprite transparente con la foto como referencia de rasgos y cabeza original como referencia de pixel art; guardar PNG y procedencia/prompt en el proyecto.
- [x] Integrar el sprite del espontáneo y verificar ciclo de carga/destrucción sin cambios de física; compilar SWF y comprobar conservación nativa.
- [x] Marcadores por división, logo descargado, paletas y menús coherentes; comprobar SSR/estructura y compilación.
- [x] Ejecutar lint, tipos, verificaciones pertinentes y build; actualizar vista propia y documentación. La disponibilidad HTTP no sustituye una prueba visual de navegador.

El navegador de pruebas mantiene una restricción de acceso previamente comunicada. No se utilizará otro navegador o automatización para eludirla. Los PNG locales generados sí se inspeccionan con el visor de archivos.

**Verificación:** lint, tipos y las13verificaciones de `verify:football-heads` pasan. El SWF compila con FFDec y se conserva el contenido nativo respecto al SWF previo ya validado, pues el archivo original de Descargas ya no está; el procedimiento y hashes figuran en `docs/football-heads-visitor-head.md`. La revisión detectó que un mínimo de60px podía tapar los avisos a escala pequeña: corregido a medidas proporcionales, con comprobación de1321anchos entre280y1600. SSR y PostCSS pasan. Build final de la escala corregida con salida0; revisión independiente confirma margen mínimo4,15px respecto al origen de la cuenta atrás. Vista propia reiniciada con el build final.

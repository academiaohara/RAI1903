# Cabeza del espontáneo, revisión de ojeras

PNG activo: `public/juegos/football-heads/original/heads/visitor-bald-beard-v2.png`. Editado con la herramienta integrada `image_gen`, usando la versión anterior como único objetivo. El usuario pidió ojeras más marcadas; se conserva la silueta, cara, estilo de píxeles y transparencia. La versión anterior se mantiene en `visitor-bald-beard.png`. La ruta nueva evita reutilizar el sprite anterior en caché.

Inspección: PNG RGBA de1286×1223, alfa0 en las esquinas. SHA256: `153879fce1a00559241c93a5af02a814efa78fde4a9d047b50b5e6cc1ff69865`. Resultado copiado íntegro del directorio de imágenes generadas; no se retocó con otra herramienta.

En el partido se ajusta al rectángulo visual nativo de StreakerHead:51×48 y anclaje(-25,-27), medido de DefineSprite138/DefineShape137. La versión anterior usaba40×40 por el diámetro del círculo físico; ese círculo sigue con radio20. El nuevo tamaño afecta al dibujo y conserva la posición y movimiento nativos.

## Prompt exacto

Use case: precise-object-edit. Edit target: the attached existing transparent pixel-art bald grey-bearded head sprite. Change ONLY the under-eye area: add much more pronounced tired dark circles and puffy eye bags beneath BOTH eyes. Use clearly visible stepped pixel bands of muted brown-grey and dark mauve, with a pale highlight at the bottom of each puffy bag, matching the existing chunky pixel-art palette. Make the lower eyelids look heavier and more tired while preserving the existing eye position, iris colour, eyebrows, nose, mouth, beard, bald scalp, ears, facial identity, head outline, gaze direction, dimensions, framing and coarse square-pixel style. Keep this same single isolated head, no body, no added props, no text. Preserve the existing genuine transparent background and alpha around the silhouette. Do not add a square background, external shadow or halo. The dark eye bags must remain obvious when the sprite is rendered at about fifty pixels.

## Compilación

El puente se recompiló desde el AS3 original previamente exportado, sobre el SWF validado anterior `bd365404cc2fe9b920aaa6aab93bea167dd09f2ec7baef3821c8353ff7366797`, conservado en `artifacts/original-football/pre-overlay-validated.swf`. Se verificaron los1.203bloques visuales/audio/timeline,85clases y742métodos Box2D antes de publicar. SWF nuevo: `34ddbf3001f942d9da71dee77577a9d5aca37665dae1d4be7c0aa8be145c54e9`; evidencia en `artifacts/original-football/overlay-native-verification.json`. La comparación es contra la versión validada anterior; el3992.swf original ya no está en Descargas. No acredita una prueba visual en navegador.


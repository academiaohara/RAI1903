# Cabeza del espontáneo — 23 de noviembre de 2026

PNG inicial conservado: `public/juegos/football-heads/original/heads/visitor-bald-beard.png`. La [versión activa con ojeras y tamaño visual corregido](football-heads-visitor-head-v2.md) utiliza `visitor-bald-beard-v2.png`. Generado con la herramienta integrada `image_gen`, con transparencia, sin API/CLI externa. La foto adjunta por el usuario sirve de referencia de rasgos; una cabeza del original aportada anteriormente sirve de referencia de pixel art. No se reemplazan retratos de futbolistas.

El resultado se conserva íntegro en el proyecto. Inicialmente se dibujó a40×40 usando el diámetro de colisión; el dibujo nativo medido después es51×48, anclado en(-25,-27). El puente ya usa sus límites visuales reales. El cuerpo físico y su desplazamiento/bote no cambian; mientras carga o si falla se mantiene el dibujo original.

Archivo RGBA de1286×1223,768.509bytes; alfa transparente en las esquinas. SHA256: `0f712eaac849334a300d98ca3c4a0defd4676d64823fb3c668eee9967922f772`. Inspeccionado visualmente y leído con System.Drawing; no se retocó ni convirtió el resultado de la herramienta.

## Prompt utilizado

Use case: style-transfer. Asset type: a single transparent pixel-art videogame head sprite for Sports Heads Football Championship. Input image 1 (photo) is the identity/appearance reference: preserve the recognizable bald oval head, prominent ears, pale warm skin, short grey-white beard and moustache, blue-grey eyes, serious eyebrow expression, mature facial lines. Input image 2 is only a style reference for the original game's chunky low-resolution cartoon head, dark pixel outline and limited flat shaded palette. Draw ONLY ONE isolated head, no shoulders, suit, collar, neck, microphone, text, badges or background. Three-quarter view looking slightly towards screen-right. Make an expressive broad oval silhouette that reads clearly at 44 pixels. Genuine classic pixel art with crisp blocky square pixels, 2-pixel dark outline, simple facial features and 4-6 skin shades, flat 2D sprite; avoid photorealism, smooth vector gradients, high-detail painting, glow or shadows outside the silhouette. Full head including ears, not cropped, centered with modest transparent padding. Transparent RGBA background. No alternate heads, no contact sheet.

## Referencias locales

- Foto: `codex-clipboard-5550f807-0a13-434e-922d-be4f168822cb.jpg`, adjunta por el usuario.
- Estilo: `codex-clipboard-aa2c41b7-13ba-48a7-a08c-3e8c20b86a62.png`, cabeza original adjunta anteriormente.
- Original de generación conservado: `.codex/generated_images/01a1f04c-b9d4-79a1-a39a-e844dd90e440/exec-6a3d5bd4-faf2-407c-bf80-6268dcfbadf1.png` en el perfil del usuario.

## Compilación del puente

Al compilar esta entrega, `Downloads/3992.swf` ya no estaba presente. No se relajó el control del archivo fuente de `build.ps1`: se recompiló exclusivamente MainTimeline con el AS3 original previamente exportado en `artifacts/original-football/build-source`, usando como contenedor el SWF publicado y previamente verificado de SHA256 `56743f8829d0bbe4c9bb2157cc03b002b9cbb52082fcd26930cf6b13ff316df5`. La copia previa se conserva en `artifacts/original-football/pre-visitor-validated.swf`.

Se verificó el resultado contra esa copia antes de publicarlo: solo cambia el bloque ActionScript201; se conservan1.203bloques visuales/audio/timeline,85clases y742métodos Box2D. Evidencia: `artifacts/original-football/visitor-native-verification.json`. SHA256 nuevo: `bd365404cc2fe9b920aaa6aab93bea167dd09f2ec7baef3821c8353ff7366797`. Esta comprobación es una comparación contra la versión ya validada, no una nueva lectura del archivo original ausente, y no acredita una partida visual en navegador.

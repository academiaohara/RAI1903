# Santamaria y marca RAI HEADS — 24 de noviembre de 2026

El usuario aportó tres fotos para mejorar el parecido de Santamaria y usar su cabeza en la marca del juego. El jugador conserva el ID `real-aviles-industrial-2627-head-3`, club, posición, habilidades y progreso. No se ha cambiado la selección de los otros jugadores.

## Archivos activos

- Cabeza: `public/juegos/football-heads/cabezas/2026-27/real-aviles-industrial-2627-head-3-v2.png`.
- Logo autocontenido: `public/juegos/football-heads/rai-heads-logo.svg`.
- Vista PNG del logo: `artifacts/santamaria-brand/rai-heads-logo-preview.png`.
- Constructor: `node scripts/build-football-heads-logo.mjs --bounds=184,102,881,1093`.
- Procedencia del logo: `public/juegos/football-heads/rai-heads-logo.provenance.json`.

La cabeza se generó con la herramienta integrada `image_gen`, con fondo transparente. Se conservan el PNG original anterior y los píxeles íntegros de la nueva generación. Versión nueva RGBA1254×1254,863.947bytes, SHA256 `6f1419a1de67cba2a0510ecc99e9a402fd79bb746cc3a026a6ccf1c44bafa0d6`. Versión anterior SHA256 `5e9419a5e5470b57eb92a62b0fed40cbafa799e8d905c6f37989f8bddad7889f`.

El SVG combina exactamente el PNG nuevo, embebido en base64, con wordmark vectorial RAI HEADS azul/blanco, contorno azul marino y acento granate. No sintetiza otra cara ni lleva una placa opaca detrás. Se integra en la portada y cabecera secundaria; el selector de Juegos usa la cabeza. La portada mantiene sus cinco acciones y los temas de división.

## Referencias y prompt

Fotos adjuntas por el usuario: `codex-clipboard-0cf27077-068e-479c-9c6b-95fb46ec3835.jpg`, `codex-clipboard-647d43c0-3e5c-4de5-9bc4-076c9736a729.jpg` y `codex-clipboard-774edd4a-bf56-4410-8520-955e82fbe779.jpg`. La primera guía el parecido frontal y las otras dos aportan vistas complementarias. El moño de la tercera foto es de la persona del fondo y no se incorpora. La versión anterior del sprite guía la dirección de la mirada y el estilo pixelado.

Use case: style-transfer / identity-preserve. Create an improved, recognizably accurate Santamaria head sprite for the existing Sports Heads style football game. Image1 is the MAIN identity photo: warm medium-tan skin, very closely buzzed dark brown hair with a high/receding hairline and a tiny darker strip on top, broad forehead, brown eyes, dark eyebrows, prominent ears, a neatly trimmed short dark beard and moustache, defined jaw and friendly small tooth-showing smile. Image2 and image3 are supporting identity views of the SAME foreground footballer. IMPORTANT for image3: use only the man in front with arms spread; the tall dark hair bun above/behind him belongs to another person in the background and MUST NOT appear on this head. Image4 is the current game sprite, used ONLY for style, orientation, outline and framing; improve its likeness rather than preserving the inaccurate face. Single isolated HEAD ONLY with no neck, shoulders, shirt, boot or body. Three-quarter view facing screen-right, both eyes visible, slightly oversized arcade proportions. Match the original game's bold dark stepped pixel outline, clear chunky square pixels, limited flat warm skin palette and simplified facial features that remain readable at44px. No photorealism, no smooth vector art, no gradients, no soft airbrushed edges. Include the whole skull and both ears without cropping. Centered with modest transparent padding, no text, no extra heads, no background rectangle or external shadows. Real transparent RGBA background. This exact sprite will also become the mascot in the RAI HEADS logo, so make the likeness clear, friendly and distinctive.

## Encuadre y transparencia

El PNG generado contiene algunos píxeles con alfa1cerca de los bordes, invisibles en la imagen pero incluidos por un recorte que buscase cualquier alfa no-cero. Eso habría hecho la cara más pequeña al encajar el lienzo entero en44×44.

El render nativo busca el núcleo con alfa>=128 y usa el método anterior como respaldo si todo el dibujo es translúcido. Los límites visibles son(184,102,881,1093); el SVG usa los mismos límites en su viewBox interno. No se modifica el PNG. Cabezas0/255conservan sus límites y el tamaño de dibujo nativo44×44/o51×48del espontáneo. La regresión reproduce ruido alfa1/127, umbral128, transparencia total y respaldo translúcido.

La compilación AS3 se hizo contra el SWF anterior validado `73e5e9fcd8ec19031b6c2cdbbe39077be568bf92dc9069f16a501de44274ae10`, pues el3992.swf original sigue ausente de Descargas. Se preservaron1.203bloques visuales/audio/timeline,85clases y742métodos Box2D antes de publicar. SWF nuevo: `6a2e09022c87a9a800d328a50ba9192d242c9ca2f4d87ecf50ff7ecfcb9558e6`. Evidencia: `artifacts/original-football/head-alpha-native-verification.json`. El cambio es de encuadre visual; no cambia geometría o física.

## Validación

PNG y render del SVG inspeccionados como archivos locales. Logo con el PNG exacto, alfa transparente, texto completo y sin recortes. SSR de las tres divisiones mantiene cinco acciones y nombre accesible. Las comprobaciones de código, reglas y compilación se registran en el plan de esta entrega. La partida visual en navegador no se ha probado por la restricción de acceso guardada; se diferencia de la inspección de los archivos.


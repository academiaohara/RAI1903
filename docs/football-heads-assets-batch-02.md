# RAI Heads — entrega de arte 02

Fecha: 2026-11-19. Sigue el reparto y el encargo de bota de `football-heads-coordinacion.md`.

| Recurso | Archivo final | Resolución | Peso |
|---|---|---|---|
| Balón blanco y azul noche | `public/juegos/football-heads/balon.png` | 256 × 256, PNG alfa | 70.276 bytes |
| Bota negra, suela blanca y tacos | `public/juegos/football-heads/bota.png` | 256 × 128, PNG alfa | 23.819 bytes |
| Misma bota con vendaje en cruz | `public/juegos/football-heads/bota-lesion.png` | 256 × 128, PNG alfa | 27.531 bytes |

Los tres recursos están registrados en `lib/football-heads/art-manifest.ts`. Se utiliza el cargador y el anclaje de bota ya incorporados por Claude. Ambas variantes comparten dimensiones y límites visibles idénticos (x24–228, y5–121), por lo que no cambia su registro al alternar. Conservan el tobillo en la zona del punto de giro contractual (64,40).

Generados con la herramienta integrada `image_gen`; la variante lesionada es una edición de la bota normal. Los originales permanecen conservados en la salida de generación. La preparación para web solo ajusta resolución, transparencia y compresión. Se ha comprobado alfa real, márgenes y resolución de cada PNG.

Validación del 19 de noviembre: los tres PNG responden HTTP 200 desde el servidor activo `http://localhost:3005`, y las dimensiones y el canal alfa del contenido servido coinciden con esta tabla. La ruta `/juegos/football-heads` también responde HTTP 200 y renderiza RAI Heads.

## Prompts

### Balón

> Use case: stylized-concept. Asset type: a single football sprite for an original 2D browser arcade game. Create ONE isolated perfectly round classic association football, white panels and dark midnight navy #0b1b2c pentagonal panels, simple readable traditional football pattern with thick clean navy seams and outline. Flat cartoon cel shading with only 2–3 tones, soft upper-left highlight and very subtle lower-right shading, no photorealism, no 3D scene. Square 256×256 transparent PNG, circle centered and almost filling canvas with tiny even safe margins, no cropped edge. The game rotates this image so use a balanced composition. No cast shadow, ground, stand, glow, motion lines, extra balls, text, numbers, logo, watermark, border or background. TRUE alpha transparency. Style should suit thick-outline caricature football heads with a navy/lime arcade interface. This asset must read clearly when displayed at32px.

### Bota normal

> Use case: stylized-concept. ONE original 2D cartoon BOOT SPRITE for a classic football-heads browser game, NOT a realistic product photo. Single compact black football cleat in STRICT SIDE VIEW facing RIGHT: heel LEFT, upturned rounded toe RIGHT, glossy black upper, thick white sole, FOUR short chunky grey cleats/studs clearly visible under the sole, and one short white sock cuff above the ankle. Thick dark midnight navy #0b1b2c contour, bold simple forms, flat 2–3-tone cel shading, small top-left highlight. Only the boot and the short cuff, no leg, head, body, loose laces, badge, real brand stripes, logo, text, extra boot, ground or cast shadow. TRUE transparent background. CRITICAL CANVAS AND REGISTRATION: wide 2:1 canvas, 256 units wide by128 units high. The short sock starts near y8; the ankle pivot is at x64,y40 (quarter canvas width, about one-third canvas height). Sock centered around x64, heel near x32, rounded toe reaches about x240, sole/studs bottom near y118. Keep those exact relative proportions with clear transparent margins, everything inside canvas. Side-on silhouette, not angled in perspective. This sprite will rotate around the ankle at x64,y40, displayed about58px wide, so keep large readable shapes. No bandage or injury in this normal version.

### Bota lesionada

> Edit ONLY the supplied original cartoon boot sprite. Preserve the EXACT same boot silhouette, facing-right strict side view, black glossy upper, white sole, four grey studs, short white sock, navy outline, highlights, proportions, canvas dimensions, transparent margins and every item's position. Do not zoom, crop, recenter, rotate, reshape or redraw the footwear. Add ONLY TWO broad white/off-white adhesive bandage strips crossing in a clear X over the middle of the BLACK upper (over the instep, in front of the ankle), to signal the temporary injured/no-kick version. The bandage is pasted onto the existing leather, not a separate floating object. Give the tape subtle light grey edging and minimal crease marks, thick readable cartoon shapes visible at58px. Keep the rest identical to the normal boot so switching variants during a match has no visual jump. No text, symbols, real brands, second boot, background or ground shadow. Preserve true alpha transparency and the same 2:1 sprite registration.

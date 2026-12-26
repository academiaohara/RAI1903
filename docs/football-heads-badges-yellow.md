# Insignias amarillas de RAI Heads

Fecha: 2026-11-19. Nueve insignias completas creadas con la habilidad **imagegen**, modo integrado (`image_gen.imagegen`), una llamada por archivo y como máximo dos llamadas simultáneas. No se utilizó CLI ni API externa. Escritura exclusiva (`flag: "wx"`), sin sobrescribir archivos existentes.

## Referencia y tratamiento

Máster inspeccionado y usado como referencia en las nueve llamadas:

`C:/Users/34717/.codex/generated_images/01a1f04c-b9d4-79a1-a39a-e844dd90e440/exec-6d8b8ff1-a73c-48c5-8e9a-a75fb89e647a.png`

Cada llamada recibió ese archivo en `referenced_image_paths` y `transparent_background: true`. Los originales se conservaron en `.codex/generated_images`; todos son PNG de 1254 × 1254 con alfa.

Normalización determinista con Sharp, sin repintar: `trim({ threshold: 1 })`, `resize(148, 148, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: "lanczos3" })`, extensión transparente de 6 px por lado y PNG con `compressionLevel: 9`.

## Entrega y QA

Inspeccionados visualmente los nueve originales y los nueve finales. Misma familia amarilla, contorno azul noche y símbolo blanco. Espontáneo vestido con camiseta, pantalón, zapatos y bufanda. Único texto del lote: **VAR**, correcto.

Verificado por archivo: 160 × 160, canal alfa real, alfa mínimo 0 y máximo 255, contenido dentro de x/y = 6…153. Algunos extremos horizontales terminan en x = 152 por el ajuste proporcional de un píxel; todos conservan al menos 6 px transparentes de margen.

| Archivo final | Dimensiones | Bytes | Original |
|---|---:|---:|---|
| `public/juegos/football-heads/objetos/bomb.png` | 160 × 160 | 29695 | `C:\Users\34717\.codex\generated_images\01a1f087-007f-7c12-b348-9326a99b6511\exec-6b8d190f-2082-4c6b-a51e-a9fc86fb8708.png` |
| `public/juegos/football-heads/objetos/deadball.png` | 160 × 160 | 30197 | `C:\Users\34717\.codex\generated_images\01a1f087-007f-7c12-b348-9326a99b6511\exec-3ef87887-338a-4dc6-aacc-c5a032d022e2.png` |
| `public/juegos/football-heads/objetos/bigball.png` | 160 × 160 | 28457 | `C:\Users\34717\.codex\generated_images\01a1f087-007f-7c12-b348-9326a99b6511\exec-e4f32fa8-275c-4962-bd67-7d98654e43ba.png` |
| `public/juegos/football-heads/objetos/bounce.png` | 160 × 160 | 30455 | `C:\Users\34717\.codex\generated_images\01a1f087-007f-7c12-b348-9326a99b6511\exec-ae083769-7010-4ca9-91cb-2c42a43fe7fb.png` |
| `public/juegos/football-heads/objetos/smallball.png` | 160 × 160 | 28753 | `C:\Users\34717\.codex\generated_images\01a1f087-007f-7c12-b348-9326a99b6511\exec-d2b724d5-b66f-49ed-a524-25030054e06d.png` |
| `public/juegos/football-heads/objetos/streaker.png` | 160 × 160 | 33069 | `C:\Users\34717\.codex\generated_images\01a1f087-007f-7c12-b348-9326a99b6511\exec-a4e7692f-d5d4-4c35-b2ce-2cb15171c724.png` |
| `public/juegos/football-heads/objetos/gravity.png` | 160 × 160 | 28839 | `C:\Users\34717\.codex\generated_images\01a1f087-007f-7c12-b348-9326a99b6511\exec-723d6742-5080-4ce7-bb67-00d9d9ae9028.png` |
| `public/juegos/football-heads/objetos/ghost.png` | 160 × 160 | 29463 | `C:\Users\34717\.codex\generated_images\01a1f087-007f-7c12-b348-9326a99b6511\exec-ba0c0075-751d-450d-ab3d-a996f2634230.png` |
| `public/juegos/football-heads/objetos/var.png` | 160 × 160 | 29272 | `C:\Users\34717\.codex\generated_images\01a1f087-007f-7c12-b348-9326a99b6511\exec-39865a8d-c8b0-4b7a-84cf-d9872f12b3dc.png` |

Peso total: **268200 bytes**.

## Prompts exactos

Textos completos enviados a la herramienta, con el prefijo compartido reproducido en cada llamada.

### bomb

```text
Use case: precise-object-edit. Asset type: complete 2D cartoon power-up badge for a football-heads browser game. Input image 1 is the approved badge style master and edit target. Preserve its exact starburst seal silhouette, point count, orientation, placement, soft gradient, tiny top-left highlight, thick dark navy #0b1b2c outline, and clean game-icon finish. Change the green fill only to category YELLOW #ffcf3a with a soft yellow/gold gradient. Replace the central lightning bolt with the requested symbol below, using bold WHITE shapes with a thick NAVY #0b1b2c outline. One large, centered, instantly readable symbol; legible when the whole badge is displayed at 56px. Keep genuine transparent alpha outside the full badge, with no background, ground shadow, letters, watermark, or extra objects. Do not change the badge geometry or crop it. Single square image, one badge only.
Requested symbol: one bold round cartoon bomb with a short curved lit fuse and a tiny spark. The bomb body is predominantly WHITE with navy outline, with a small navy fuse cap; do not draw a football or any other symbol.
```

### deadball

```text
Use case: precise-object-edit. Asset type: complete 2D cartoon power-up badge for a football-heads browser game. Input image 1 is the approved badge style master and edit target. Preserve its exact starburst seal silhouette, point count, orientation, placement, soft gradient, tiny top-left highlight, thick dark navy #0b1b2c outline, and clean game-icon finish. Change the green fill only to category YELLOW #ffcf3a with a soft yellow/gold gradient. Replace the central lightning bolt with the requested symbol below, using bold WHITE shapes with a thick NAVY #0b1b2c outline. One large, centered, instantly readable symbol; legible when the whole badge is displayed at 56px. Keep genuine transparent alpha outside the full badge, with no background, ground shadow, letters, watermark, or extra objects. Do not change the badge geometry or crop it. Single square image, one badge only.
Requested symbol: a bold WHITE football with simple NAVY pentagon panels, paired with one small heavy gym weight in the lower foreground, communicating a heavy dead ball. Use one integrated, uncluttered emblem. The weight has a simple white body with thick navy outline and no numbers or lettering.
```

### bigball

```text
Use case: precise-object-edit. Asset type: complete 2D cartoon power-up badge for a football-heads browser game. Input image 1 is the approved badge style master and edit target. Preserve its exact starburst seal silhouette, point count, orientation, placement, soft gradient, tiny top-left highlight, thick dark navy #0b1b2c outline, and clean game-icon finish. Change the green fill only to category YELLOW #ffcf3a with a soft yellow/gold gradient. Replace the central lightning bolt with the requested symbol below, using bold WHITE shapes with a thick NAVY #0b1b2c outline. One large, centered, instantly readable symbol; legible when the whole badge is displayed at 56px. Keep genuine transparent alpha outside the full badge, with no background, ground shadow, letters, watermark, or extra objects. Do not change the badge geometry or crop it. Single square image, one badge only.
Requested symbol: one very large bold WHITE football with a few large NAVY pentagon panels, nearly filling the central area of the yellow starburst. No arrows, no lettering, no additional balls. It must read as a GIANT football with a simple confident silhouette.
```

### bounce

```text
Use case: precise-object-edit. Asset type: complete 2D cartoon power-up badge for a football-heads browser game. Input image 1 is the approved badge style master and edit target. Preserve its exact starburst seal silhouette, point count, orientation, placement, soft gradient, tiny top-left highlight, thick dark navy #0b1b2c outline, and clean game-icon finish. Change the green fill only to category YELLOW #ffcf3a with a soft yellow/gold gradient. Replace the central lightning bolt with the requested symbol below, using bold WHITE shapes with a thick NAVY #0b1b2c outline. One large, centered, instantly readable symbol; legible when the whole badge is displayed at 56px. Keep genuine transparent alpha outside the full badge, with no background, ground shadow, letters, watermark, or extra objects. Do not change the badge geometry or crop it. Single square image, one badge only.
Requested symbol: one bold WHITE football with a few simple NAVY pentagon panels, positioned slightly above a curved ground-level rebound arc with two short springy upward bounce/motion marks. All motion marks are white with thick navy outline. Simple integrated symbol that clearly reads as an ELASTIC BOUNCING FOOTBALL. No arrows, lettering, or extra objects.
```

### smallball

```text
Use case: precise-object-edit. Asset type: complete 2D cartoon power-up badge for a football-heads browser game. Input image 1 is the approved badge style master and edit target. Preserve its exact starburst seal silhouette, point count, orientation, placement, soft gradient, tiny top-left highlight, thick dark navy #0b1b2c outline, and clean game-icon finish. Change the green fill only to category YELLOW #ffcf3a with a soft yellow/gold gradient. Replace the central lightning bolt with the requested symbol below, using bold WHITE shapes with a thick NAVY #0b1b2c outline. One large, centered, instantly readable symbol; legible when the whole badge is displayed at 56px. Keep genuine transparent alpha outside the full badge, with no background, ground shadow, letters, watermark, or extra objects. Do not change the badge geometry or crop it. Single square image, one badge only.
Requested symbol: a TINY bold WHITE football with simple NAVY pentagon panels, centered between two large inward-facing measuring brackets, communicating SMALL SIZE. The tiny football must be noticeably smaller than the football in a normal emblem, while the white/navy brackets give the overall central symbol a strong readable presence. Keep just the tiny ball and the measuring brackets, no ruler ticks, numbers, arrows, letters, or extra balls.
```

### streaker

```text
Use case: precise-object-edit. Asset type: complete 2D cartoon power-up badge for a football-heads browser game. Input image 1 is the approved badge style master and edit target. Preserve its exact starburst seal silhouette, point count, orientation, placement, soft gradient, tiny top-left highlight, thick dark navy #0b1b2c outline, and clean game-icon finish. Change the green fill only to category YELLOW #ffcf3a with a soft yellow/gold gradient. Replace the central lightning bolt with the requested symbol below, using bold WHITE shapes with a thick NAVY #0b1b2c outline. One large, centered, instantly readable symbol; legible when the whole badge is displayed at 56px. Keep genuine transparent alpha outside the full badge, with no background, ground shadow, letters, watermark, or extra objects. Do not change the badge geometry or crop it. Single square image, one badge only.
Requested symbol: a bold stylized RUNNING FOOTBALL FAN silhouette with a long fluttering SCARF trailing behind. The fan is FULLY CLOTHED in a simple white shirt, white shorts and white shoes with thick navy outline; the head is a simple featureless white circle. Dynamic running pose with bent arms and legs, readable as one uncluttered symbol. This is a harmless clothed spectator running across the pitch: absolutely NO nudity, underwear, exposed torso, genital detail, or suggestive imagery. No lettering.
```

### gravity

```text
Use case: precise-object-edit. Asset type: complete 2D cartoon power-up badge for a football-heads browser game. Input image 1 is the approved badge style master and edit target. Preserve its exact starburst seal silhouette, point count, orientation, placement, soft gradient, tiny top-left highlight, thick dark navy #0b1b2c outline, and clean game-icon finish. Change the green fill only to category YELLOW #ffcf3a with a soft yellow/gold gradient. Replace the central lightning bolt with the requested symbol below, using bold WHITE shapes with a thick NAVY #0b1b2c outline. One large, centered, instantly readable symbol; legible when the whole badge is displayed at 56px. Keep genuine transparent alpha outside the full badge, with no background, ground shadow, letters, watermark, or extra objects. Do not change the badge geometry or crop it. Single square image, one badge only.
Requested symbol: one large bold WHITE crescent moon with thick NAVY outline, softly rounded tips, opening to the right. Keep this moon as the only central symbol; no face, no stars, no football, no lettering. Strong simple silhouette suggesting lunar gravity.
```

### ghost

```text
Use case: precise-object-edit. Asset type: complete 2D cartoon power-up badge for a football-heads browser game. Input image 1 is the approved badge style master and edit target. Preserve its exact starburst seal silhouette, point count, orientation, placement, soft gradient, tiny top-left highlight, thick dark navy #0b1b2c outline, and clean game-icon finish. Change the green fill only to category YELLOW #ffcf3a with a soft yellow/gold gradient. Replace the central lightning bolt with the requested symbol below, using bold WHITE shapes with a thick NAVY #0b1b2c outline. One large, centered, instantly readable symbol; legible when the whole badge is displayed at 56px. Keep genuine transparent alpha outside the full badge, with no background, ground shadow, letters, watermark, or extra objects. Do not change the badge geometry or crop it. Single square image, one badge only.
Requested symbol: one friendly GHOST-LIKE FOOTBALL: a bold white football-shaped floating ghost with two large simple dark NAVY eyes, two or three big dark football pentagon panels near its rounded forehead, and a short wavy ghost tail/lower edge. White fill with thick navy outline, playful clear silhouette, no separate normal football, no crescent moon, no lettering.
```

### var

```text
Use case: precise-object-edit. Asset type: complete 2D cartoon power-up badge for a football-heads browser game. Input image 1 is the approved badge style master and edit target. Preserve its exact starburst seal silhouette, point count, orientation, placement, soft gradient, tiny top-left highlight, thick dark navy #0b1b2c outline, and clean game-icon finish. Change the green fill only to category YELLOW #ffcf3a with a soft yellow/gold gradient. Replace the central lightning bolt with the requested symbol below, using bold WHITE shapes with a thick NAVY #0b1b2c outline. One large, centered, instantly readable symbol; legible when the whole badge is displayed at 56px. Keep genuine transparent alpha outside the full badge, with no background, ground shadow, watermark, or extra objects. Do not change the badge geometry or crop it. Single square image, one badge only.
Requested symbol: one bold TV/video-review monitor, WHITE frame with thick NAVY #0b1b2c outline, a dark navy inner screen, a short white stand. Inside that screen display the exact uppercase letters "VAR" in large bold WHITE block typography. Text (verbatim): "VAR" — exactly V, A, R, in that order, no extra letters. This is the ONLY badge allowed any text. Prioritize a broad rectangular monitor screen and very large readable VAR letters; do not draw antennas, footballs, magnifying glasses, people, buttons, extra captions, or any other elements. Keep the yellow starburst silhouette and registration identical to the reference.
```


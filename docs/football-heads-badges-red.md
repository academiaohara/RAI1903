# RAI Heads — seis insignias rojas

Generadas el 2026-11-19 mediante la herramienta integrada `image_gen`; una llamada por archivo. Sin CLI/API alternativa. Se inspeccionaron visualmente los originales y los PNG finales.

## Referencia compartida

Imagen 1 de las seis llamadas, usada como referencia de estilo y registro:

`C:/Users/34717/.codex/generated_images/01a1f04c-b9d4-79a1-a39a-e844dd90e440/exec-6d8b8ff1-a73c-48c5-8e9a-a75fb89e647a.png`

## Entrega y comprobaciones

Normalización determinista con Sharp: `trim()` de margen transparente → `resize(148, 148, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })` → `extend({ top: 6, bottom: 6, left: 6, right: 6, background: { r: 0, g: 0, b: 0, alpha: 0 } })` → PNG con compresión 9. No se repintaron símbolos ni fondos. Los originales permanecen en `.codex/generated_images`. Los archivos finales se crearon con `flag: "wx"` para no sobrescribir recursos existentes.

Se verificó en los seis PNG: 160 × 160, canal alfa, píxeles totalmente transparentes y opacos, y todo el contenido no transparente dentro de los límites x/y 6…153. La revisión visual confirmó fondo transparente, color de penalización rojo, símbolos blancos con borde azul noche y lectura consistente en el set.

| ID | Archivo final | Dimensiones | Bytes | Píxeles transparentes | Límites alfa (x₀,y₀,x₁,y₁) |
|---|---|---|---:|---:|---|
| `slow` | `public/juegos/football-heads/objetos/slow.png` | 160 × 160 | 31134 | 10446 | 6, 6, 152, 153 |
| `lowjump` | `public/juegos/football-heads/objetos/lowjump.png` | 160 × 160 | 31028 | 10528 | 6, 6, 152, 153 |
| `iceself` | `public/juegos/football-heads/objetos/iceself.png` | 160 × 160 | 30522 | 10427 | 6, 6, 152, 153 |
| `smallgoal` | `public/juegos/football-heads/objetos/smallgoal.png` | 160 × 160 | 31568 | 10483 | 6, 6, 152, 153 |
| `shrink` | `public/juegos/football-heads/objetos/shrink.png` | 160 × 160 | 31160 | 10420 | 6, 6, 152, 153 |
| `broken` | `public/juegos/football-heads/objetos/broken.png` | 160 × 160 | 31301 | 10503 | 6, 6, 152, 153 |

## Fuentes y prompts exactos

Los originales son 1254 × 1254 con alfa. Cada bloque siguiente es el prompt completo enviado a la herramienta junto con la referencia común y `transparent_background: true`.

### slow

Fuente seleccionada:

`C:/Users/34717/.codex/generated_images/01a1f090-5771-7de3-8cd2-81f80e43e7a4/exec-28b14a43-04b6-4f05-b504-a20296604879.png`

```text
Use case: style-transfer.
Asset type: complete raster power-up badge for a football-heads browser game, final size 160 × 160.
Input image 1 is the MASTER STYLE REFERENCE. Match its exact rounded starburst seal silhouette, centered registration, thick dark navy #0b1b2c outline, soft radial fill gradient, tiny upper-left shine, bold simple cartoon forms and crisp proportions. Make a coherent sibling of this badge.
Recolor only the green seal fill to penalty RED #ef4f5f, with a softly lighter upper-left and darker lower-right. Replace its central lightning with the symbol specified below. Keep the seal otherwise unchanged.
The central symbol must be LARGE WHITE with thick #0b1b2c outlines and minimal pale-grey cel shading; instantly readable when the entire badge is rendered at only 56px. Original 2D browser-game artwork, no letters, no text, no watermark. One complete isolated badge centered on a square TRANSPARENT canvas. TRUE alpha background outside the silhouette, no solid background, no checkerboard, no drop shadow. Leave about 6px transparent margin at final 160px size.
Central symbol: One unmistakable side-view cartoon SNAIL: large rounded spiral shell, short white creeping body, two simple eye stalks. Compact friendly silhouette, the spiral is thick navy and the shell/body are white. No arrows and no extra objects.
```

### lowjump

Fuente seleccionada:

`C:/Users/34717/.codex/generated_images/01a1f090-5771-7de3-8cd2-81f80e43e7a4/exec-24fa9184-a3f1-4301-9c1f-8b34cf76af30.png`

```text
Use case: style-transfer.
Asset type: complete raster power-up badge for a football-heads browser game, final size 160 × 160.
Input image 1 is the MASTER STYLE REFERENCE. Match its exact rounded starburst seal silhouette, centered registration, thick dark navy #0b1b2c outline, soft radial fill gradient, tiny upper-left shine, bold simple cartoon forms and crisp proportions. Make a coherent sibling of this badge.
Recolor only the green seal fill to penalty RED #ef4f5f, with a softly lighter upper-left and darker lower-right. Replace its central lightning with the symbol specified below. Keep the seal otherwise unchanged.
The central symbol must be LARGE WHITE with thick #0b1b2c outlines and minimal pale-grey cel shading; instantly readable when the entire badge is rendered at only 56px. Original 2D browser-game artwork, no letters, no text, no watermark. One complete isolated badge centered on a square TRANSPARENT canvas. TRUE alpha background outside the silhouette, no solid background, no checkerboard, no drop shadow. Leave about 6px transparent margin at final 160px size.
Central symbol: A COMPRESSED COIL SPRING with one thick DOWNWARD ARROW directly above it. The short squashed spring is white with a thick navy outline and 3 broad coil turns. Large white downward arrow with navy outline points straight DOWN toward the compressed spring. No upward arrows.
```

### iceself

Fuente seleccionada:

`C:/Users/34717/.codex/generated_images/01a1f090-5771-7de3-8cd2-81f80e43e7a4/exec-c5adf603-b55c-4918-a5be-085e7d94fe27.png`

```text
Use case: style-transfer.
Asset type: complete raster power-up badge for a football-heads browser game, final size 160 × 160.
Input image 1 is the MASTER STYLE REFERENCE. Match its exact rounded starburst seal silhouette, centered registration, thick dark navy #0b1b2c outline, soft radial fill gradient, tiny upper-left shine, bold simple cartoon forms and crisp proportions. Make a coherent sibling of this badge.
Recolor only the green seal fill to penalty RED #ef4f5f, with a softly lighter upper-left and darker lower-right. Replace its central lightning with the symbol specified below. Keep the seal otherwise unchanged.
The central symbol must be LARGE WHITE with thick #0b1b2c outlines and minimal pale-grey cel shading; instantly readable when the entire badge is rendered at only 56px. Original 2D browser-game artwork, no letters, no text, no watermark. One complete isolated badge centered on a square TRANSPARENT canvas. TRUE alpha background outside the silhouette, no solid background, no checkerboard, no drop shadow. Leave about 6px transparent margin at final 160px size.
Central symbol: One large CRACKED ICE CUBE, slightly isometric with three broad white/pale-blue faces, a clear thick navy jagged crack running through the front face. Very simple large readable geometry, minimal cool pale blue shading, no snowflakes, no extra objects.
```

### smallgoal

Fuente seleccionada:

`C:/Users/34717/.codex/generated_images/01a1f090-5771-7de3-8cd2-81f80e43e7a4/exec-e33ccef5-a204-4860-8813-21dda4220db0.png`

```text
Use case: style-transfer.
Asset type: complete raster power-up badge for a football-heads browser game, final size 160 × 160.
Input image 1 is the MASTER STYLE REFERENCE. Match its exact rounded starburst seal silhouette, centered registration, thick dark navy #0b1b2c outline, soft radial fill gradient, tiny upper-left shine, bold simple cartoon forms and crisp proportions. Make a coherent sibling of this badge.
Recolor only the green seal fill to penalty RED #ef4f5f, with a softly lighter upper-left and darker lower-right. Replace its central lightning with the symbol specified below. Keep the seal otherwise unchanged.
The central symbol must be LARGE WHITE with thick #0b1b2c outlines and minimal pale-grey cel shading; instantly readable when the entire badge is rendered at only 56px. Original 2D browser-game artwork, no letters, no text, no watermark. One complete isolated badge centered on a square TRANSPARENT canvas. TRUE alpha background outside the silhouette, no solid background, no checkerboard, no drop shadow. Leave about 6px transparent margin at final 160px size.
Central symbol: A small WHITE FOOTBALL GOAL with thick navy outline and a sparse simple navy net, plus TWO BOLD WHITE HORIZONTAL ARROWS outlined navy pointing INWARD toward the goal: arrow on left points RIGHT, arrow on right points LEFT. The inward arrowheads approach the center, clearly indicating shrinkage; avoid outward arrows.
```

### shrink

Fuente seleccionada:

`C:/Users/34717/.codex/generated_images/01a1f090-5771-7de3-8cd2-81f80e43e7a4/exec-e17036eb-84af-4db2-bd06-7279160755b1.png`

```text
Use case: style-transfer.
Asset type: complete raster power-up badge for a football-heads browser game, final size 160 × 160.
Input image 1 is the MASTER STYLE REFERENCE. Match its exact rounded starburst seal silhouette, centered registration, thick dark navy #0b1b2c outline, soft radial fill gradient, tiny upper-left shine, bold simple cartoon forms and crisp proportions. Make a coherent sibling of this badge.
Recolor only the green seal fill to penalty RED #ef4f5f, with a softly lighter upper-left and darker lower-right. Replace its central lightning with the symbol specified below. Keep the seal otherwise unchanged.
The central symbol must be LARGE WHITE with thick #0b1b2c outlines and minimal pale-grey cel shading; instantly readable when the entire badge is rendered at only 56px. Original 2D browser-game artwork, no letters, no text, no watermark. One complete isolated badge centered on a square TRANSPARENT canvas. TRUE alpha background outside the silhouette, no solid background, no checkerboard, no drop shadow. Leave about 6px transparent margin at final 160px size.
Central symbol: A SMALL CARTOON HUMAN HEAD in white with a thick navy outline, two navy dot eyes, a tiny smile and simple short hair; beside it one large thick WHITE DOWNWARD ARROW outlined navy. The arrow points straight DOWN and the small head clearly conveys shrinking. No body and no text.
```

### broken

Fuente seleccionada:

`C:/Users/34717/.codex/generated_images/01a1f090-5771-7de3-8cd2-81f80e43e7a4/exec-44143eb5-8253-4f06-bd14-c2374d6a11b6.png`

```text
Use case: style-transfer.
Asset type: complete raster power-up badge for a football-heads browser game, final size 160 × 160.
Input image 1 is the MASTER STYLE REFERENCE. Match its exact rounded starburst seal silhouette, centered registration, thick dark navy #0b1b2c outline, soft radial fill gradient, tiny upper-left shine, bold simple cartoon forms and crisp proportions. Make a coherent sibling of this badge.
Recolor only the green seal fill to penalty RED #ef4f5f, with a softly lighter upper-left and darker lower-right. Replace its central lightning with the symbol specified below. Keep the seal otherwise unchanged.
The central symbol must be LARGE WHITE with thick #0b1b2c outlines and minimal pale-grey cel shading; instantly readable when the entire badge is rendered at only 56px. Original 2D browser-game artwork, no letters, no text, no watermark. One complete isolated badge centered on a square TRANSPARENT canvas. TRUE alpha background outside the silhouette, no solid background, no checkerboard, no drop shadow. Leave about 6px transparent margin at final 160px size.
Central symbol: One BROKEN FOOTBALL BOOT in profile facing RIGHT, rendered predominantly white with thick navy outlines. A clear wide jagged break splits the boot upper at the middle, with the toe and heel slightly separated and 3 broad football studs under the white sole. Recognizable broken cleat, no foot, no leg, no bandage, no text, no brand logo.
```

## Alcance

Solo se añadieron las seis insignias rojas y este documento. No se editó el manifiesto, la UI, la coordinación ni recursos de otras familias. El registro en `pickups` queda para la integración del responsable principal.


# RAI Heads — entrega de arte 01

Fecha: 2026-11-19. Trabajo realizado siguiendo la prioridad del [encargo de imágenes para Codex](football-heads-codex-assets.md): las tres cabezas del Real Avilés Industrial.

## Entrega

| ID | Jugador | Referencia local | PNG final | Peso |
|---|---|---|---|---|
| `real-aviles-industrial-head-1` | Javi Cueto, dorsal 10 | `public/plantilla/2526/10.webp` | `public/juegos/football-heads/cabezas/real-aviles-industrial-head-1.png` | 69.433 bytes |
| `real-aviles-industrial-head-2` | Kevin Bautista, dorsal 8 | `public/plantilla/2526/8.webp` | `public/juegos/football-heads/cabezas/real-aviles-industrial-head-2.png` | 70.020 bytes |
| `real-aviles-industrial-head-3` | Jean-Sylvain Babin, dorsal 5 | `public/plantilla/2526/5.webp` | `public/juegos/football-heads/cabezas/real-aviles-industrial-head-3.png` | 74.450 bytes |

Los tres archivos están registrados en `lib/football-heads/art-manifest.ts`. El motor y el selector de jugadores ya consumen ese registro. Esta entrega se limita al arte y su registro para permitir trabajo simultáneo sobre el motor.

Formato: 512 × 512, PNG con alfa real, cabeza sola orientada hacia la derecha, sin cuello, camiseta, textos ni accesorios ajenos a la referencia. Pelo y orejas quedan dentro del lienzo. Cada imagen pesa menos de 150 KB. Se han conservado los originales generados; la preparación para web usa reducción de resolución y compresión PNG con Sharp.

Generación: herramienta integrada `image_gen`, una llamada por jugador y fotografía local como referencia de identidad. Las caricaturas son una interpretación artística de las referencias.

Validación de esta entrega: `npm run typecheck` y `npm run lint` completados sin errores. Las tres rutas PNG responden con HTTP 200 y `image/png` en el servidor activo `http://127.0.0.1:3005`. Se han comprobado resolución, alfa, márgenes y peso desde los bytes servidos. La generación y el registro se mantienen separados de los cambios simultáneos en el motor y la interfaz.

## Prompts utilizados

Especificación común, seguida de la descripción individual:

> Use case: stylized-concept. Create ONE production-ready 2D football browser-game HEAD SPRITE, using the supplied footballer photograph solely as the identity reference. Preserve the player's recognizable face, skin tone, hairline, haircut, facial hair and visible distinguishing features, in a friendly athletic caricature. Huge roughly circular head, slightly exaggerated eyebrows and determined confident half-smile, subtle three-quarter view facing RIGHT. Thick clean dark navy outline #0b1b2c, simple bold shapes, flat cel shading with 2–3 tones, tiny upper-left highlight. Original artwork, coherent hand-drawn cartoon style, not a photo or 3D render. HEAD ONLY: absolutely no neck, shoulders, jersey, boot, ball, text, numbers, badge, border, background, shadow on the ground, grid, checkerboard or extra object. A single isolated head centered on a square 512×512 transparent canvas, head roughly400px wide with equal clear margins, all hair and ears completely inside canvas. Real alpha transparency. Keep enough broad facial detail to remain readable at80px. No harsh mockery. This is one asset from a coherent set; maintain the same thick navy contour and three-tone cartoon rendering for every player.

- **Javi Cueto:** Young light-skinned man with short wavy light brown hair, clean-shaven face, strong straight dark eyebrows, longish oval face and brown eyes. Match photo identity closely.
- **Kevin Bautista:** Light-to-medium tan skin, neatly side-combed dark brown hair with close-cut sides, short dark boxed beard and moustache, dark eyebrows, small metallic earring. Match photo identity closely.
- **Jean-Sylvain Babin:** Dark-skinned man with extremely short shaved hair, broad strong jaw and face, subtle close stubble, dark eyebrows, calm firm determined expression and small ear stud. Match photo identity closely.

## Coordinación y siguiente lote

Esta entrega cubre 3 de las 120 cabezas del encargo. El resto de jugadores, los fondos, el balón y los iconos siguen pendientes. Antes de generar caras reconocibles de otros clubes conviene asignar referencias verificadas; los clubes sin nombres reales deben conservar la identificación explícita como personajes genéricos.

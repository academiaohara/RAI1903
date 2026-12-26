# Cabezas 2026/27 · lote B

Fecha: 2026-11-21. **21 cabezas entregadas**, tres por club: Ferrol, Logroñés, Lugo, Mérida, Mirandés, Ponferradina y Pontevedra. Real Unión se reasignó a otro lote antes de generar; no se ha creado ni modificado ningún archivo de ese club.

Método: habilidad **imagegen**, herramienta integrada, una llamada por jugador y máximo tres llamadas simultáneas. Se inspeccionó cada foto y el máster antes de generar. La foto fija la identidad; el máster fija exclusivamente el estilo. Los originales generados se conservaron.

Los **prompts completos exactos**, las rutas de las fotos y los originales, los destinos y todos los metadatos están en [football-heads-portraits-2627-batch-b.json](football-heads-portraits-2627-batch-b.json).

Normalización en dos pipelines de Sharp: `trim → resize(72×72, contain, nearest, alpha) → extend(4 px por lado) → buffer`; después `resize(160×160, nearest) → PNG compressionLevel 9`. No se repintó ni suavizó el arte. Escritura exclusiva: ningún recurso existente fue sobrescrito.

QA: inspección visual de los 21 originales y los 21 PNG finales. Cada final mide 160 × 160, conserva alfa real y márgenes transparentes de al menos 8 px; sus bloques RGBA de 2 × 2 coinciden exactamente, confirmando la ampliación nearest del lienzo nativo de 80 × 80. Solo cabeza, sin cuello/camiseta, tres cuartos mirando a la derecha. El alfa máximo del original de David Navarro es 254 y se ha preservado; los otros máximos son 255.

| Club | Jugador | Archivo | Bytes |
|---|---|---|---|
| ferrol | Álvaro Ramón | `public/juegos/football-heads/cabezas/2026-27/ferrol-2627-head-1.png` | 10709 |
| ferrol | Dani Ojeda | `public/juegos/football-heads/cabezas/2026-27/ferrol-2627-head-2.png` | 10418 |
| ferrol | Fabio | `public/juegos/football-heads/cabezas/2026-27/ferrol-2627-head-3.png` | 10223 |
| logrones | Anai Morales | `public/juegos/football-heads/cabezas/2026-27/logrones-2627-head-1.png` | 9403 |
| logrones | David Navarro | `public/juegos/football-heads/cabezas/2026-27/logrones-2627-head-2.png` | 10473 |
| logrones | Latif Issman | `public/juegos/football-heads/cabezas/2026-27/logrones-2627-head-3.png` | 8886 |
| lugo | Gallar | `public/juegos/football-heads/cabezas/2026-27/lugo-2627-head-1.png` | 10898 |
| lugo | Pol Moreno | `public/juegos/football-heads/cabezas/2026-27/lugo-2627-head-2.png` | 10329 |
| lugo | Ulloa | `public/juegos/football-heads/cabezas/2026-27/lugo-2627-head-3.png` | 10528 |
| merida | Guagua | `public/juegos/football-heads/cabezas/2026-27/merida-2627-head-1.png` | 10271 |
| merida | Jota | `public/juegos/football-heads/cabezas/2026-27/merida-2627-head-2.png` | 10845 |
| merida | Koné | `public/juegos/football-heads/cabezas/2026-27/merida-2627-head-3.png` | 10618 |
| mirandes | Joaquin | `public/juegos/football-heads/cabezas/2026-27/mirandes-2627-head-1.png` | 10321 |
| mirandes | Markel lozano | `public/juegos/football-heads/cabezas/2026-27/mirandes-2627-head-2.png` | 10295 |
| mirandes | Unzueta | `public/juegos/football-heads/cabezas/2026-27/mirandes-2627-head-3.png` | 10465 |
| ponferradina | Arturo Molina | `public/juegos/football-heads/cabezas/2026-27/ponferradina-2627-head-1.png` | 10334 |
| ponferradina | Borja Valle | `public/juegos/football-heads/cabezas/2026-27/ponferradina-2627-head-2.png` | 10428 |
| ponferradina | SanEmeterio | `public/juegos/football-heads/cabezas/2026-27/ponferradina-2627-head-3.png` | 10198 |
| pontevedra | Pape Gaye | `public/juegos/football-heads/cabezas/2026-27/pontevedra-2627-head-1.png` | 9315 |
| pontevedra | Vidorreta | `public/juegos/football-heads/cabezas/2026-27/pontevedra-2627-head-2.png` | 10545 |
| pontevedra | Yelko Pino | `public/juegos/football-heads/cabezas/2026-27/pontevedra-2627-head-3.png` | 10415 |

Peso total de los 21 PNG: **215917 bytes**.


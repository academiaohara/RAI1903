# RAI Heads — entrega de arte 03

Fecha: 2026-11-19. Completado el encargo de Claude de 22 insignias de modificadores y el extra de pantalla VAR.

## Recursos entregados

Todos los modificadores están en `public/juegos/football-heads/objetos/{id}.png`, registrados en `pickups` de `lib/football-heads/art-manifest.ts`.

| Familia | Cantidad | Identificadores |
|---|---:|---|
| Verde: ventaja | 7 | `speed`, `jump`, `freeze`, `biggoal`, `grow`, `legbreak`, `charge` |
| Roja: penalización | 6 | `slow`, `lowjump`, `iceself`, `smallgoal`, `shrink`, `broken` |
| Amarilla: efecto compartido | 9 | `bomb`, `deadball`, `bigball`, `bounce`, `smallball`, `streaker`, `gravity`, `ghost`, `var` |

Los 22 PNG miden 160 × 160, tienen alfa real y al menos 6 px de margen transparente. Peso total: 674216 bytes. El motor muestra cada insignia completa a 56 px, sin recortarla en círculo. La leyenda de «Cómo jugar» consume las mismas rutas y conserva su alternativa de texto mientras carga o si falla una imagen.

Extra: `public/juegos/football-heads/var-pantalla.png`, 640 × 360, PNG con alfa, 170263 bytes. Registrado como `varScreen` en el manifiesto, campo opcional en `MatchArt` y cargado por la UI. `drawVar` lo usa como marco, conserva el monitor procedural si falta y dibuja en vivo la revisión, el progreso y la decisión. Las reglas y los eventos del VAR no se han cambiado.

Vista de conjunto con ejemplos a 96 px y al tamaño real de partido (56 px): [football-heads-modificadores-preview.png](../artifacts/football-heads-modificadores-preview.png).

## Generación y prompts

Se utilizó la herramienta integrada `image_gen`: una llamada por cada insignia y otra por la pantalla VAR, con transparencia solicitada en todas. El rayo verde fue la referencia visual común para generar las otras 21 insignias. Los originales permanecen en la carpeta de imágenes generadas de Codex. La preparación final con Sharp solo ajusta resolución, margen transparente y compresión; no sustituye la generación del dibujo.

Prompts exactos, rutas originales y tamaños de cada archivo:

- [Insignias verdes y pantalla VAR](football-heads-badges-green.md).
- [Insignias rojas](football-heads-badges-red.md).
- [Insignias amarillas](football-heads-badges-yellow.md).

## Validación

- Catálogo, manifiesto y carpeta coinciden exactamente en los 22 identificadores.
- Comprobados tamaño, alfa 0–255, esquinas transparentes y márgenes de los 22 PNG. Revisada la lámina a dos tamaños.
- Las 22 insignias, la pantalla VAR y la ruta del juego responden HTTP 200 desde `http://localhost:3005`.
- `npm run lint`, `npm run typecheck`, `npm run verify:football-heads` (cuatro suites) y `npm run build`: salida 0. Las verificaciones incluyen el VAR y las carteras individuales añadidas por Claude.
- Revisión independiente del marco VAR: texto dentro de pantalla, alternativa sin imagen y sin mutar el estado de revisión durante el dibujo.

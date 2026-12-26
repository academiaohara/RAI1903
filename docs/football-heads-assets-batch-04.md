# RAI Heads — 2026/27 y 60 retratos del grupo I

Entrega del 21 de noviembre de 2026, a partir del listado de clubes y las fotos aportadas por el usuario.

## Datos del juego

El juego usa `data/football-heads/clubs-2026-27.ts`: los dos grupos exactos de veinte clubes facilitados por el usuario. Ya no importa el catálogo antiguo de rivales ni `baseTeamsGrupo2` de 2025/26. El CMS y `data/mock.ts` de la web no se han modificado.

Los elegibles del grupo I proceden de `data/football-heads/players-2026-27.json`: tres jugadores por club, exactamente los sesenta archivos de `Football heads/`. «Imga» conserva el nombre confirmado por el usuario. Los dorsales 1–3 y los arquetipos del juego son provisionales; no se presentan como dorsales oficiales de 2026/27. El grupo II mantiene tres jugadores genéricos por club hasta que se aporten sus fotos/nombres.

UD Ourense tiene identidad y escudo propios, separados de Ourense CF. Castilla pasa al grupo II; salen los clubes que no aparecen en el listado del usuario. Los cuarenta clubes tienen escudo local disponible. Los estadios sin metadatos confirmados muestran «Estadio por confirmar».

El listado recibido define la composición de grupos. Las carreras del juego empiezan en la jornada 1 con resultados propios, sin importar los puntos ni la forma real de las tablas pegadas.

La clave de guardado incluye `2026-27`; la clave antigua se conserva y no se mezcla su calendario con los nuevos clubes. Las mejoras y consumibles siguen comprándose directamente junto a las habilidades, sin tienda ni ventana de compra.

## Retratos entregados

Los 60 PNG están en `public/juegos/football-heads/cabezas/2026-27/{playerId}.png` y registrados en `lib/football-heads/art-manifest.ts`. Cada identificador coincide con el catálogo de selección. No se reutilizan las caras antiguas de Cueto, Bautista o Babin para jugadores nuevos.

Todos miden 160 × 160, tienen transparencia real, margen mínimo de 8 px y bloques de píxel de 2 × 2 idénticos. Peso total: 621699 bytes. Se conservan los PNG originales de generación y las fotos aportadas sin modificar.

Se usó `image_gen` integrado, una generación por jugador. Las fotos son referencias de identidad y los recortes del original son referencias de estilo. El primer retrato de Cayarga fija el estilo común; las otras cabezas se generan a partir de su foto individual y esa referencia. La preparación con Sharp ajusta resolución/márgenes con vecino más próximo en dos pasos, sin repintar los rasgos. El menú y el motor desactivan el suavizado para estas imágenes.

[Lámina de los 60 retratos a tamaño nativo](../artifacts/football-heads-2026-27-grupo-I.png).

Prompts exactos, fotos de referencia, PNG originales y metadatos finales:

- [Lote A: 18 retratos](football-heads-portraits-2627-batch-a.json).
- [Lote B: 21 retratos](football-heads-portraits-2627-batch-b.json).
- [Lote C: 6 retratos](football-heads-portraits-2627-batch-c.json).
- [Lote principal: 15 retratos](football-heads-portraits-2627-root.json).

## Equipaciones

También se corrigieron tres paletas heredadas: Arenas, rojo/negro según [su web oficial](https://arenasclub.com/mikel-escobar-centenario/); Barakaldo, amarillo/negro según [la ficha oficial del club](https://www.barakaldocf.com/el-club/); Cultural, blanco con detalles rojos y verdes según [la presentación oficial 2026/27](https://www.cydleonesa.com/noticias/la-cultural-y-deportiva-leonesa-presenta-sus-equipaciones-para-la-temporada-202627). El dibujo usa dos colores y valores HEX aproximados, no códigos oficiales de marca.

## Comprobaciones

Catálogo y fotos: 40 clubes únicos, veinte por grupo, sesenta selecciones exactas, todos los archivos de referencia y escudos existentes. Retratos: coincidencia exacta de sesenta IDs/archivos, dimensiones, transparencia, márgenes y bloques de píxel comprobados. Detalle por imagen en `artifacts/football-heads-2026-27-portraits-validation.json`.

TypeScript, ESLint, las cuatro verificaciones de temporada, motor, controles y logros, y la compilación de producción pasan. Se mantienen las correcciones de física, saque, bota y tamaños que Claude dejó terminadas, documentadas en `football-heads-referencia-original.md`. Comprobación adicional de React SSR sin navegador: año y jugador actuales, un retrato, veinte filas y seis controles directos de mejora/consumibles.

La prueba visual automática del navegador no se ejecutó: el acceso a la vista local fue rechazado por el permiso del navegador. La lámina se revisó desde los archivos locales, sin acceder al origen bloqueado.

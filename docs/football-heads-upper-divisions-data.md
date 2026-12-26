# Football Heads: clubes de Primera y Segunda, 2026/27

Consulta realizada el 22 de noviembre de 2026 en las páginas oficiales de LaLiga:

- [20 clubes de Primera División](https://www.laliga.com/laliga-easports/clubes).
- [22 clubes de Segunda División](https://www.laliga.com/laliga-hypermotion/clubes).
- [Clasificación y puestos de Segunda División](https://www.laliga.com/laliga-hypermotion/clasificacion).

`data/football-heads/upper-divisions-2026-27.ts` contiene los nombres, estadios y clubes de estas dos competiciones. Sus 42 identidades no se repiten entre sí ni con los 40 clubes de Primera Federación indicados por el usuario en `clubs-2026-27.ts`. No importa los clubes de `data/segunda-division-teams.ts`, que corresponden a 2025/26.

Los escudos son los PNG oficiales, almacenados localmente en `public/juegos/football-heads/escudos/2026-27/`. El archivo `provenance.json` conserva URL original, tamaño y SHA-256 de cada uno. Las respuestas consultadas se guardaron como evidencia en `artifacts/football-heads-divisions/`.

Cada equipo nuevo dispone de tres personajes genéricos: equilibrado, potente y ágil. Están identificados como `Jugador 1`, `Jugador 2` y `Jugador 3`, con `rosterVerified: false`. Los jugadores elegidos y las ilustraciones existentes de Primera Federación se mantienen en su catálogo original.

`lib/football-heads/divisions.ts` define formatos, dificultad y colores: rojo para Primera Federación, azul para Segunda y dorado para Primera. La división inicial de un club se utiliza para selección y amistosos. Durante una carrera se debe utilizar `career.division`, porque el club puede ascender o descender.

Primera Federación conserva dos grupos de 20, con 38 jornadas; Segunda tiene 22 clubes y 42 jornadas; Primera tiene 20 clubes y 38 jornadas. La carrera respeta el límite solicitado: no hay descenso por debajo de Primera Federación.

Validación de catálogo, escudos, Unicode, formatos y dificultad:

```sh
npx --yes tsx scripts/verify-football-heads-division-data.ts
```

# Adaptación del Football Championship original

**Objetivo:** usar el partido y el campo del SWF aportado por el usuario dentro de la temporada de Primera Federación existente.

**Arquitectura:** Ruffle 0.8.0 autoalojado ejecuta una copia modificada y reproducible de `3992.swf`. Un puente ActionScript comunica selección, mejoras, teclado, pausa y resultados con React. La liga de 40 clubes, sus retratos, clasificación, guardado y playoff siguen en `season.ts` y `SeasonHub`.

**Decisión autorizada:** el usuario pidió adaptar este archivo original y arreglar el campo. El área jugable es 800 × 480; el SWF de 800 × 540 incluye además una barra inferior de enlaces. Se conserva la geometría de juego y se elimina esa barra de la vista.

- [x] Compilar una copia parcheada del SWF, conservando Box2D, botas, obstáculos, objetos y campo; evitar anuncios, seguimiento, navegación y guardados ingleses.
- [x] Añadir el runtime local y un adaptador con el contrato del motor existente. Comprobar que cada resultado se entrega una sola vez y que los errores de carga dejan una salida clara.
- [x] Integrar el partido en la pantalla existente con proporción 5:3, local a la izquierda, visitante a la derecha y marcador RFEF. Mantener los controles de temporada y amistoso.
- [x] Verificar protocolo, conservación binaria, lint, tipos, suites de regresión y build; actualizar la vista previa propia. Comprobaciones técnicas correctas.
- [ ] Prueba visual completa del SWF en navegador: pendiente de autorización del origen previamente rechazado. Las pruebas estáticas y del adaptador no la sustituyen.

**Revisión necesaria:** carga lenta/fallida, abandono durante carga, pausa y pérdida de foco, partidas locales y visitante humano, empate en eliminatoria, retrato no disponible. La prueba visual del origen local continúa pendiente de autorización del navegador; no se sustituye por automatización alternativa.

**Coordinación:** Codex reserva archivos nuevos `scripts/football-heads-original/`, `lib/football-heads/original-runtime.ts`, `public/vendor/ruffle/0.8.0/`, `public/juegos/football-heads/original/`, y la integración puntual en `FootballHeadsGame.tsx` y su CSS. No se modifica `engine.ts`, `season.ts` ni el hub que Claude puede estar editando.

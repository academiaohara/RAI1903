# Carrera de tres divisiones y reglas de temporada

**Petición:** corregir letras acentuadas del gol; añadir Primera y Segunda con ascensos y descensos; Primera Federación es el límite inferior; reiniciar mejoras entre temporadas; temporada siempre clásica de 60 segundos y CPU automática por división; conservar opciones en amistoso; colores por división.

**Arquitectura:** se conservan el SWF, el contrato de partido y las carteras individuales. `season.ts` amplía la carrera con división y asignación persistente de 82 clubes a 20/22/20/20 plazas. Las partidas antiguas se normalizan como Primera Federación y mantienen su progreso. Los datos superiores proceden de la lista oficial de clubes de LaLiga 2026/27; sus tres jugadores usan retratos genéricos hasta disponer de referencias.

**Reglas:** Primera20/38jornadas con campeón y tres descensos. Segunda22/42 con dos ascensos directos, playoff3º–6º por otra plaza y cuatro descensos. Primera Federación conserva sus dos grupos, campeones y playoff existentes; no hay descensos inferiores. Los clubes se intercambian entre ligas sin duplicarse. Al cambiar de temporada se ponen a cero las cuatro mejoras de los tres jugadores; se conservan monedas, consumibles e historial.

**Interfaz:** el vestuario no muestra selectores de duración, CPU ni reglas. El partido de carrera fija60s/clásico y calcula dificultad por división y rival; amistoso conserva sus selectores. La clasificación, límites de jornadas, historial y cierre cambian según la división. Tema rojo en Federación, azul en Segunda y dorado en Primera, heredado por portada, marcador y resultado.

- [x] Datos oficiales, división y metadatos/paletas; 82 clubes únicos y escudos locales.
- [x] Motor de carrera, calendario, playoff, transición mundial de plantillas, descenso limitado y migración/validación de guardados.
- [x] Tildes Unicode completas en el texto nativo del gol; regresión con Avilés, Málaga, Cádiz, Hércules, Peña y otras combinaciones.
- [x] Integración de vestuario, menús, marcador y amistosos; reglas fijas de carrera y temas.
- [x] Simular ascensos Federación→Segunda→Primera, título y descensos; probar reinicio de los tres jugadores, continuidad y guardados antiguos. Ejecutar lint/tipos/suites/build y actualizar vista propia.

**Comprobación final:** `npm run lint`, `npm run typecheck`, las once verificaciones de `npm run verify:football-heads` y `npm run build` terminan con salida 0. El SWF se recompiló con FFDec y su verificación binaria conserva 1.203 bloques nativos, 85 clases y 742 métodos Box2D. SHA256 publicado: `56743f8829d0bbe4c9bb2157cc03b002b9cbb52082fcd26930cf6b13ff316df5`. La revisión independiente detectó y permitió corregir el guardado de carteras próximas al límite de monedas y los estados hover que aún usaban rojo fijo. Se impide comprar al cerrar una temporada antes de reiniciar mejoras. Vista propia reiniciada; comprobación de disponibilidad HTTP 200 para página, SWF y escudo nuevo.

**Límite de validación:** la herramienta no pudo enlazar la pestaña de la vista local y anteriormente recibió un bloqueo guardado. No se sustituirá la prueba del navegador por un acceso alternativo al origen bloqueado. Se distinguen las verificaciones de código de una partida visual real.

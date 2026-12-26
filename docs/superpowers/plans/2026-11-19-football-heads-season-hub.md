# RAI Heads — inicio y pantalla de temporada

**Objetivo:** aplicar el diseño solicitado directamente por el usuario: cinco opciones en inicio y una pantalla de temporada con jugador a la izquierda, próximo partido al centro y clasificación a la derecha.

**Diseño:** se reutiliza el estadio CSS de la portada como fondo común. Se conserva el motor y el guardado por jugador. La tienda se abre sobre la pantalla de temporada; el tipo de amistoso se elige dentro de Amistoso. Se adopta CPU / dos jugadores locales, según los modos ya acordados.

## Trabajo

- [x] Portada: exactamente Continuar temporada, Nueva temporada, Cómo se juega, Logros y Amistoso. Nueva temporada abre la selección existente; solo Crear temporada reemplaza la carrera.
- [x] Extraer el estadio a `StadiumBackdrop.tsx` y sus estilos para todas las pantallas de menú.
- [x] Crear `SeasonHub.tsx`: una cara seleccionable con flechas, cuatro mejoras reales y monedas; próximo encuentro y Jugar partido; tabla compacta con veinte equipos y cambio de grupo.
- [x] Integrar el hub en `FootballHeadsGame.tsx`, retirar la navegación fragmentada de temporada y conservar dificultad, duración, reglas, tienda, final de temporada y progreso.
- [x] Ajustar ayuda/amistoso/logros al fondo común. La elección CPU / dos locales queda dentro de Amistoso.
- [x] Verificar navegación, cancelar/confirmar nueva temporada, selección de jugador, compras y regreso tras partido. Comprobar lint, tipos, cuatro suites y compilación.

## Revisión

La portada no debe borrar progreso al abrir Nueva temporada o cancelar. Cambiar de jugador debe actualizar también su cartera y habilidades; Jugar partido debe usar ese jugador. Los veinte equipos deben verse simultáneamente en el panel de escritorio. En pantallas estrechas se admite apilar y desplazar, conservando todos los controles. La tienda debe cerrar con Escape y devolver el foco al botón que la abrió.

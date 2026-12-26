# Selector de equipos por liga

**Petición:** selección de equipo al crear partida con jerarquía país, liga y equipo, inspirada en FIFA. Las flechas laterales cambian la fila seleccionada. Se aplica a nueva temporada y a ambos clubes del amistoso. Además, el selector superior de Juegos debe mostrar RAI HEADS bajo la cabeza.

**Catálogo:** España es el único país del catálogo actual. Se presentan Primera, Segunda y los dos grupos de Primera Federación. Nueva temporada usa la composición inicial; amistoso usa la asignación vigente de la carrera para respetar ascensos y descensos. No se añaden países o equipos ficticios.

**Interacción:** tarjeta con país, fila de liga con flechas y fila de club con gran escudo, nombre y contador. Izquierda/derecha recorre circularmente liga o clubes según el foco; arriba/abajo cambia la fila. Botones, teclado y nombres accesibles. Se conserva el equipo al navegar por otras ligas dentro del selector. Versión compacta para los dos lados del amistoso.

- [x] Añadir etiqueta RAI HEADS debajo del icono del selector general; comprobar tamaño80×56, accesibilidad, lint/tipos/build.
- [x] Modelo puro de ligas y selección; comprobar82clubes, límites circulares y asignación tras ascensos sin modificar datos.
- [x] Componente reutilizable y estilos, navegación por filas y escudos locales; comprobar tres divisiones y variante compacta.
- [x] Integrar en nueva temporada y amistosos, adaptar foco/trampa del diálogo y mantener selección de jugadores, confirmación y ajustes de amistoso.
- [x] Ejecutar lint/tipos/verificaciones/build final, revisar y actualizar vista propia. La prueba visual de navegador mantiene la limitación de acceso previamente comunicada.

**Validación:** modelo RED→GREEN,82clubes y composición actual tras ascensos, selección vacía y navegación circular; sin mutación de carrera/catálogo. SSR de8variantes(full/compact×4ligas), identificadores distintos para dos selectores, callbacks reales de teclado, memoria de liga y foco; PostCSS correcto. Revisión independiente de foco, guardados y configuración amistosa sin hallazgos. Lint,tipos,17verificaciones y build final con salida0. No se modifican SWF, física ni reglas. La vista propia se reinicia con la entrega completa, incluido el rótulo RAI HEADS del icono.

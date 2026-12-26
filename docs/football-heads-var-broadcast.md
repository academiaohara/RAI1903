# Panel VAR y celebración en castellano

Petición del23de noviembre de2026: retirar el nombre del equipo tras marcar y reproducir la tarjeta negra de retransmisión aportada en `codex-clipboard-ea8b9190-0bd7-4ed3-b296-250590083829.png`.

La celebración nativa y el anuncio usan literalmente «¡Goooooool!». Se mantiene el escritor con fuente de dispositivo para conservar el signo de apertura, el tamaño y los filtros nativos. El motor Canvas anterior utiliza el mismo mensaje. La comprobación vio el fallo con el texto anterior y pasa con el nuevo.

El VAR se dibuja en AS3: rectángulo negro350×180, insignia VAR de48×24 con borde blanco, título de revisión/decisión y estado amarillo. Textos: «REVISIÓN», «COMPROBANDO EL GOL», «DECISIÓN», «GOL VÁLIDO» y «GOL ANULADO». Las fuentes de dispositivo permiten los acentos. Se conserva la contrarreflexión de cada campo de texto para que pueda leerse con el campo reflejado.

La decisión ocurre en el fotograma78y la resolución al126, como antes. Una revisión confirmada concede un gol y una anulada reinicia sin sumarlo. Se conserva la pausa y la lógica de activación del modo ampliado. El cierre o destrucción elimina panel y referencias. `verify-var-panel.mjs` recorre16combinaciones de reflejo, resolución, lado nativo y autor, además del clásico y limpieza.

El gran aviso HTML que se superponía al panel nativo se ha sustituido por un estado `sr-only`, manteniendo el anuncio accesible. El encabezado del resultado tenía otra regla de fondo distinta a la del marcador del campo: se elimina el fondo oscuro y se muestra el PNG de LaLiga con filtro de silueta negra sobre blanco, sin modificar su transparencia ni Federación.

El SWF se recompiló desde el AS3 original cacheado contra el contenedor previamente validado `34ddbf3001f942d9da71dee77577a9d5aca37665dae1d4be7c0aa8be145c54e9`, pues3992.swf ya no está en Descargas. Antes de publicar se verificaron1.203bloques nativos,85clases y742métodos Box2D sin cambios. SWF nuevo: `73e5e9fcd8ec19031b6c2cdbbe39077be568bf92dc9069f16a501de44274ae10`. Evidencia: `artifacts/original-football/goal-var-native-verification.json`. La comprobación no es una nueva comparación con el archivo original ausente ni una prueba visual de navegador.

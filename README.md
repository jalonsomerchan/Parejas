# Parejas

Puzle de emparejar fichas, hecho con React, TypeScript y Vite. En la portada elige el nivel y pulsa Jugar. Toca el nombre del tablero y la colección para personalizarlos. Desde la pausa puedes volver al inicio. Para cambiar solo las ilustraciones, pulsa Pausa → Cambiar temática. La pausa reúne también los ajustes, estadísticas, nueva partida y reinicio; las cuatro acciones habituales permanecen en la barra inferior.

## Ejecución

Usa Node 24 y npm. Instala con `npm ci` y ejecuta `npm run dev` para desarrollo. Para probar la PWA ejecuta `npm run build` y después `npm run preview`. Para publicar, sirve el contenido de `dist/` en la raíz de un sitio HTTPS.

Una vez completada la primera carga y la instalación del service worker, se puede recargar sin conexión. El progreso, las marcas y la intensidad de animaciones se guardan en localStorage, por navegador y origen. Borrar los datos del sitio borra la partida. La PWA comprueba actualizaciones al arrancar, al volver a primer plano, al recuperar la conexión y cada minuto en primer plano, sin reutilizar la caché HTTP del service worker. Si hay una nueva versión instalada, la aplica en la portada o al pausar, guardando la partida y las estadísticas; no recarga durante una jugada. Se mantiene la recarga sin conexión y no se borra el almacenamiento local.

## Reglas y controles

- Retira imágenes idénticas. Una ficha libre tiene al menos un lado horizontal abierto y ninguna ficha superior en la misma columna y fila.
- Pulsa una ficha seleccionada para soltarla. Arrastra para desplazar, usa la pinza o la rueda para ampliar y Centrar para restablecer la vista.
- Cada partida tiene tres pistas. Cada retirada, mezcla o acción de deshacer cuenta como un movimiento. Reiniciar restaura el reparto original y las pistas.
- La pausa y los menús detienen el reloj. El cronómetro se reanuda al volver a jugar. Pulsa Continuar en la portada para recuperar la partida.

## Implementación

- `src/engine.ts` aplica las reglas. Las coordenadas lógicas son independientes de la perspectiva.
- `src/generator.ts` crea tableros simétricos con perfiles adaptados a la orientación inicial. La orientación del reparto se conserva durante la partida.
- `src/solver.ts` construye una ruta de parejas libres antes de asignarles ilustraciones. El validador reproduce todas las retiradas y exige un tablero vacío. Si tras varios intentos no aparece una ruta para la geometría restante, la mezcla redistribuye el mismo conjunto de imágenes en filas simétricas y las resuelve de fuera hacia dentro.
- `src/catalog.ts` dibuja las seis colecciones. `src/Art.tsx` crea los símbolos SVG reutilizables. `src/Board.tsx` gestiona las fichas y los gestos.
- `src/state.ts` gestiona la partida y las marcas. `src/storage.ts` encapsula el almacenamiento local.

## Verificación

- `npm test` comprueba las reglas, el catálogo, las doce formas distintas por nivel y orientación, y mil semillas por cada combinación de nivel y orientación. Repite la validación después de una mezcla parcial.
- `npm run lint` ejecuta Oxlint.
- `npm run test:pwa` simula dos despliegues con la caché HTTP de Pages: comprueba la actualización al recuperar el foco, que no interrumpe una partida, que conserva progreso y estadísticas y que sigue funcionando sin conexión.
- `npm run e2e` compila y levanta una vista previa temporal. Requiere los navegadores de Playwright, instalables con `npx playwright install chromium webkit`. Ejecuta partidas en WebKit móvil y Chromium en tablet y escritorio. Incluye una recarga sin red, gestos, cambios de temática, reinicio, victoria y estadísticas.
- `node icons.mjs` regenera los PNG de instalación a partir del SVG original con Chromium.

## GitHub Pages

El destino previsto es [parejas.alon.one/](https://parejas.alon.one/). En [Settings → Pages](https://github.com/jalonsomerchan/Parejas/settings/pages), selecciona **GitHub Actions** como origen en **Build and deployment** y guarda `parejas.alon.one` en **Custom domain**.

En la zona DNS de `alon.one`, el registro CNAME de `parejas` debe apuntar a `jalonsomerchan.github.io`. Activa **Enforce HTTPS** cuando GitHub haya emitido el certificado. El flujo de GitHub Actions toma el dominio de los ajustes de Pages.

Después de subir el flujo de trabajo a `master`, cada push a esa rama ejecutará lint, las pruebas del motor y la compilación. Si terminan correctamente, se publicará únicamente el contenido de `dist-pages/`. También se puede iniciar el flujo manualmente desde la pestaña Actions en la rama `master`.

- `npm run build:pages` compila con base `/` y mantiene intacta la salida local `dist/`.
- `npm run preview:pages` sirve esa compilación en la raíz del servidor local.
- `npm run e2e:pages` comprueba la ruta, el manifiesto, los iconos y la partida con recarga sin conexión en los tres tamaños de pantalla.

## Analítica agregada

Analítica de juego: contamos aperturas, acciones y resultados agregados, además del tipo de dispositivo y navegador. No guardamos tu IP, User-Agent completo ni identificadores en la analítica, ni usamos cookies de medición. Respetamos DNT y GPC del navegador. Los eventos solo se envían desde el dominio HTTPS oficial; la red o el bloqueador de privacidad nunca impiden jugar. No se mide a personas únicas.

# Parejas

Puzle de emparejar fichas, hecho con React, TypeScript y Vite. En la portada elige el nivel y pulsa Jugar. Toca el nombre del tablero y la colección para personalizarlos. Desde la pausa puedes volver al inicio. Para cambiar solo las ilustraciones, toca el nombre de la temática bajo el tablero.

## Ejecución

Usa Node 24 y npm. Instala con `npm ci` y ejecuta `npm run dev` para desarrollo. Para probar la PWA ejecuta `npm run build` y después `npm run preview`. Para publicar, sirve el contenido de `dist/` en la raíz de un sitio HTTPS.

Una vez completada la primera carga y la instalación del service worker, se puede recargar sin conexión. El progreso, las marcas y la intensidad de animaciones se guardan en localStorage, por navegador y origen. Borrar los datos del sitio borra la partida.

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
- `npm run e2e` compila y levanta una vista previa temporal. Requiere los navegadores de Playwright, instalables con `npx playwright install chromium webkit`. Ejecuta partidas en WebKit móvil y Chromium en tablet y escritorio. Incluye una recarga sin red, gestos, cambios de temática, reinicio, victoria y estadísticas.
- `node icons.mjs` regenera los PNG de instalación a partir del SVG original con Chromium.

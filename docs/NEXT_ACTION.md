# Próxima acción

La próxima sesión empieza acá.

## T10. Materiales

Quinta tarea del paso 2. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 2: tareas"). Agrega al editor de T9 el resto de los materiales físicos: carritos de pelotas, conos, aros en el piso, aros de básquet fijos en los fondos y varillas en la red (con enganche y reparto a distancias iguales).

### Acordado con el usuario (2026-12-17, en el cierre de T9)

- **Aros de básquet:** un solo botón "Aro de básquet" en la paleta. Al arrastrarlo se engancha al centro del fondo más cercano (`x = 4.5`, `y = -5` o `y = 23`), y con clic se agrega en el fondo libre (máximo 2, uno por fondo); al arrastrarlo en la cancha salta al otro fondo si está libre (decisión 28).
- **Colores de conos y aros:** se agregan con color por defecto (cono naranja, aro azul) y, cuando hay un cono o aro seleccionado, aparece un selector chico de color en la paleta (naranja, amarillo, azul, rojo, verde).
- **Varillas en la red:** al agregar o arrastrar una varilla queda enganchada a la red (`y = 9`) y se desliza a lo largo (`x` de `0` a `9`). Un botón "Repartir varillas" (activo con 1 o más varillas) las distribuye dividiendo los 9 m en tramos iguales interiores (`9 * i / (n + 1)`).
- **Aspecto visual:** carrito como rectángulo redondeado con pelotitas adentro; cono como triángulo de su color; aro en el piso como anillo hueco (sin relleno); aro de básquet como tablero en el fondo + aro naranja hacia la cancha; varilla como marcador rojo/blanco sobre la red fácil de agarrar.

### Qué hacer

- Leer las decisiones 28, 32 y 33, en `diseno.md` la sección 4 (elementos de materiales) y el "Formato del dibujo" de la sección 6 (`carrito`, `cono`, `aro`, `aroBasquet`, `varilla`).
- Extender `web/src/editor/modelo.ts` con los 5 materiales nuevos (ids únicos, color en cono/aro, enganche de `aroBasquet` a fondos libres con máximo 2, enganche de `varilla` a la red `y = 9` con `x ∈ [0, 9]`, y función para repartir varillas a distancias iguales).
- Extender `web/src/editor/Paleta.tsx` con los 5 materiales en la sección "Materiales", el selector de color cuando hay un cono o aro seleccionado, y el botón "Repartir varillas" cuando hay varillas en la red.
- Extender `web/src/editor/Cancha.tsx` para dibujar cada material según lo acordado y aplicar los límites/enganches al arrastrar y soltar (incluyendo `aroBasquet` y `varilla`).
- Conectar las nuevas acciones en `web/src/paginas/Editor.tsx` (disparando el guardado automático existente).
- Tests de Vitest: modelo (alta, movimiento, enganche a red y a fondos, límite de 2 aros de básquet, cambio de color, reparto de 1/2/3 varillas, borrado) y editor (agregar/soltar materiales, cambiar color, repartir varillas y verificar el JSON que se guarda en el PUT).
- Actualizar `docs/PROJECT_MAP.md` si cambia la descripción de `web/src/editor/`.

### Archivos

- `web/src/editor/modelo.ts`, `web/src/editor/Paleta.tsx`, `web/src/editor/Cancha.tsx` y `web/src/paginas/Editor.tsx`, con sus tests (`modelo.test.ts`, `Editor.test.tsx`).
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- En el editor se pueden agregar (clic o arrastre), mover, seleccionar y borrar carritos, conos, aros en el piso, aros de básquet y varillas, y los cambios se guardan solos.
- Los conos y aros permiten cambiar de color al seleccionarlos; los aros de básquet solo se ubican en el centro de cada fondo (máximo 2); las varillas quedan siempre sobre la red y "Repartir varillas" las ubica a distancias iguales.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Las marcas —tapes, flechas, zonas y texto— (T11), los pasos y la animación (T12), y deshacer, duplicar, rotar, grilla y atajos (T13).
- Cambios en la API, salvo un error que aparezca al usarla.

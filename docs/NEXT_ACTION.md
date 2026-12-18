# Próxima acción

La próxima sesión empieza acá.

## T13. Herramientas de edición

Octava tarea del paso 2. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 2: tareas"). Agrega al editor deshacer y rehacer, duplicar, rotar, alinear a la grilla y atajos de teclado.

### Acordado con el usuario (2026-12-18, en el cierre de T12)

- **Deshacer y rehacer:** barra compacta arriba de la cancha con `Deshacer`, `Rehacer` e interruptor `Alinear a la grilla`; historial en memoria de hasta 50 cambios (se reinicia al recargar el ejercicio).
- **Duplicar:** botón `Duplicar` en la paleta (al tener un elemento seleccionado); copia el elemento con sus propiedades y su estado/recorrido en todos los pasos desplazado `+0,5 m` en `x` e `y` (limitado al área; `varilla` solo sobre la red; `aroBasquet` en el fondo libre si hay lugar) y deja seleccionada la copia.
- **Rotar:** propiedad `rotacion` en grados en el elemento para `zona`, `tape` zona, `carrito`, `texto` y `cono`, con botones `−15°` / `+15°` en la paleta; `flecha` y `tape` línea siguen girando desde sus extremos, y `varilla` / `aroBasquet` no rotan por ir fijos.
- **Alinear a la grilla:** interruptor `Alinear a la grilla` (desactivado por defecto) que dibuja una cuadrícula sutil cada `0,5 m` sobre la cancha y redondea a `0,5 m` al arrastrar/soltar elementos, extremos, esquinas y curvas (respetando `y = 9` en varillas y fondos en aros de básquet).
- **Atajos de teclado:** inactivos dentro de campos de texto y los de edición bloqueados mientras reproduce: `Ctrl/Cmd+Z` (deshacer), `Ctrl/Cmd+Shift+Z` / `Ctrl+Y` (rehacer), `Ctrl/Cmd+D` (duplicar), `Delete`/`Backspace` (borrar), `R` / `Shift+R` (rotar `+15°` / `−15°`), `G` (grilla), `Espacio` (reproducir/pausar), `←` / `→` (paso anterior/siguiente) y `Escape` (quitar selección).

### Qué hacer

- Leer las decisiones 33 y 36, y en `docs/diseno.md` la sección 4 ("Editor de ejercicios").
- Crear `web/src/editor/historial.ts` con la pila pura de deshacer/rehacer (hasta 50 estados en memoria).
- Extender `web/src/editor/coordenadas.ts` con redondeo a la grilla (`0,5 m`) respetando los límites del área y la red.
- Extender `web/src/editor/modelo.ts` con `duplicarElemento` (manteniendo propiedades y recorridos en todos los pasos) y `rotarElemento` (propiedad `rotacion` en grados para `zona`, `tape` zona, `carrito`, `texto` y `cono`).
- Extender `web/src/editor/Cancha.tsx` para dibujar la cuadrícula sutil cuando la grilla está activa, alinear arrastres/sueltas/extremos/esquinas/curvas a la grilla y aplicar `rotation` en Konva a los elementos rotables.
- Extender `web/src/editor/Paleta.tsx` con botón `Duplicar` y controles de rotación (`−15°` / `+15°` e indicador de ángulo), y `web/src/paginas/Editor.tsx` con la barra compacta (`Deshacer`, `Rehacer`, `Alinear a la grilla`), la integración del historial con el guardado automático y todos los atajos de teclado.
- Tests de Vitest: `historial.test.ts`, más tests en `coordenadas.test.ts`, `modelo.test.ts` y `Editor.test.tsx`.
- Actualizar `docs/PROJECT_MAP.md` con `web/src/editor/historial.ts`.

### Archivos

- `web/src/editor/historial.ts`, `web/src/editor/coordenadas.ts`, `web/src/editor/modelo.ts`, `web/src/editor/Cancha.tsx`, `web/src/editor/Paleta.tsx` y `web/src/paginas/Editor.tsx`, con sus tests (`historial.test.ts`, `coordenadas.test.ts`, `modelo.test.ts`, `Editor.test.tsx`).
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- En el editor se pueden deshacer y rehacer cambios (hasta 50 estados), duplicar un elemento seleccionado (con sus pasos), rotar los elementos rotables (`−15°` / `+15°`), activar/desactivar `Alinear a la grilla` (0,5 m) y usar todos los atajos de teclado acordados, guardando los cambios automáticamente.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- T14 (cierre del paso 2: revisión y prueba a mano).
- Cambios en la API, salvo un error que aparezca al usarla.

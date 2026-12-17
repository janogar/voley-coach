# Próxima acción

La próxima sesión empieza acá.

## T12. Pasos y animación

Séptima tarea del paso 2. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 2: tareas"). Agrega al editor múltiples pasos, herencia de posiciones y visibilidad, recorridos rectos o curvos por tipo y controles de reproducción animada.

### Acordado con el usuario (2026-12-18, en el cierre de T11)

- **Barra de pasos y controles de reproducción:** barra horizontal debajo de la cancha con los pasos (`Paso 1`, `Paso 2`, ...), botones para agregar paso (hereda el estado actual), mover paso (`←` / `→`), borrar paso (siempre dejando al menos 1), duración del paso en segundos (`1,5 s` por defecto, editable entre `0,3` y `10 s`) y controles de reproducción: Reproducir / Pausar, paso anterior / siguiente, Repetir (activar/desactivar) y velocidad (`0,5×`, `1×`, `1,5×`, `2×`).
- **Edición de recorridos y curvas entre pasos:** en cualquier paso posterior al primero, si un elemento cambió de posición respecto al paso anterior, se dibuja su trayectoria en la cancha con estilo distinto por tipo (`desplazamiento` continua gris oscuro, `saque` punteada naranja, `pase` punteada azul, `armado` punteada verde, `ataque` continua roja) y un manejador arrastrable en el punto de control para curvarla (más un botón "Recto" en la paleta para quitar la curva). En la paleta, al seleccionar el elemento en ese paso, se elige el tipo de recorrido (por defecto `desplazamiento` para jugadoras y `pase` para pelotas).
- **Elementos ocultos en un paso:** botón "Ocultar en este paso" / "Mostrar en este paso" en la paleta. Al editar el paso, un elemento oculto se muestra atenuado (baja opacidad) para poder seleccionarlo y volver a mostrarlo; al reproducir, desaparece por completo.
- **Herencia al reordenar o borrar pasos:** al mover o borrar un paso, se resuelve primero la posición y visibilidad efectivas de cada paso y luego se recompacta la herencia, para que cada paso conserve exactamente cómo se veía sin saltos inesperados.

### Qué hacer

- Leer las decisiones 30, 31, 33 y 36, y en `docs/diseno.md` la sección 4 ("Animación") y la sección 6 ("Formato del dibujo").
- Crear `web/src/editor/animacion.ts` con la resolución de herencia por paso (posición, visibilidad, recorrido, curva) y la interpolación lineal y cuadrática Bézier entre pasos (con soporte de velocidad y repetición).
- Extender `web/src/editor/modelo.ts` para operar sobre el paso activo (`pasoIndice`): agregar paso (copiando/heredando del anterior), reordenar y borrar pasos preservando el estado efectivo de cada paso, editar duración (`duracionMs`), alternar `visible`, cambiar tipo de `recorrido` y editar o quitar `curva`.
- Crear `web/src/editor/BarraPasos.tsx` con los pasos, orden, borrado, duración y controles de reproducción (reproducir/pausar, paso a paso, repetir y velocidad).
- Extender `web/src/editor/Cancha.tsx` y `web/src/editor/Paleta.tsx` para mostrar el paso activo o el fotograma animado, atenuar elementos ocultos en edición (ocultarlos en reproducción), dibujar trayectorias por tipo con manejador arrastrable de punto de control y mostrar los controles de recorrido/curva/visibilidad en la paleta.
- Conectar pasos, edición por paso y reproducción (`requestAnimationFrame`) en `web/src/paginas/Editor.tsx` (guardando automáticamente al editar y pausando/bloqueando edición mientras reproduce).
- Tests de Vitest: `animacion.test.ts` (herencia, interpolación recta y curva Bézier, visibilidad), `modelo.test.ts` (alta/orden/borrado de pasos con herencia, duración, recorrido, curva y visibilidad) y `Editor.test.tsx` (flujo de pasos, recorridos, ocultar/mostrar, controles de reproducción y JSON del PUT).
- Actualizar `docs/PROJECT_MAP.md` con los archivos nuevos de `web/src/editor/`.

### Archivos

- `web/src/editor/animacion.ts`, `web/src/editor/BarraPasos.tsx`, `web/src/editor/modelo.ts`, `web/src/editor/Cancha.tsx`, `web/src/editor/Paleta.tsx` y `web/src/paginas/Editor.tsx`, con sus tests (`animacion.test.ts`, `modelo.test.ts`, `Editor.test.tsx`).
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- En el editor se pueden agregar, ordenar y borrar pasos (dejando siempre al menos uno), ajustar la duración de cada paso, ocultar/mostrar elementos por paso (con herencia), mover elementos entre pasos con recorridos rectos o curvos (arrastrando el punto de control) diferenciados por tipo (`desplazamiento`, `saque`, `pase`, `armado`, `ataque`), y todos los cambios se guardan solos.
- Los controles de reproducción permiten reproducir, pausar, avanzar/retroceder paso a paso, activar repetición y cambiar velocidad (`0,5×`, `1×`, `1,5×`, `2×`).
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Deshacer y rehacer, duplicar, rotar, alinear a la grilla y atajos de teclado (T13).
- Cambios en la API, salvo un error que aparezca al usarla.

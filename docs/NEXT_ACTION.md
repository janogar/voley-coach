# Próxima acción

La próxima sesión empieza acá.

## T9. Editor base

Cuarta tarea del paso 2. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 2: tareas"). Esta tarea abre el editor de un ejercicio en `/ejercicios/:id`, con la cancha y lo mínimo para dibujar: jugadoras y pelotas en un solo paso, con guardado automático. Los demás materiales, las marcas, los pasos y la animación llegan en T10 a T12.

### Acordado con el usuario (2026-12-17, en el cierre de T8)

- **Pantalla:** el editor tiene su propia pantalla, sin la barra lateral: una barra arriba con "← Biblioteca", el nombre del ejercicio y el estado del guardado, y la cancha con todo el ancho. La ruta va fuera de `Marco`.
- **Agregar elementos:** se arrastran desde la paleta al lugar exacto, o con un clic aparecen en el centro de la cancha.
- **Jugadoras:** círculo de un color por puesto con su inicial (A, C, P, O y L). El coach es un cuadrado gris con "E".
- **409:** el editor deja de guardar solo, avisa y ofrece "Cargar la versión guardada", que descarta los cambios de esa pantalla. No hay opción para pisar lo que guardó el otro dispositivo (decisión 34).

### Qué hacer

- Leer las decisiones 28, 29, 33, 34 y 36, en `diseno.md` la sección 4 (editor) y el "Formato del dibujo" de la sección 6, y en `PROJECT_MAP.md` los endpoints de `/api/ejercicios`.
- Agregar `konva` y `react-konva` a la web.
- Editor en `/ejercicios/:id`: carga `GET /api/ejercicios/{id}`. Desde la biblioteca se llega a cada ejercicio. Un id que no existe muestra "no encontrado".
- Área de dibujo de 15 × 28 m con la cancha de vóley de 9 × 18 m centrada, horizontal y con la red vertical en el medio (decisiones 28 y 29). Se ajusta al ancho disponible sin deformarse. Las posiciones se guardan en metros con el formato de `diseno.md`, sin depender de la orientación.
- Paleta con jugadoras (armadora, central, punta, opuesta, líbero y coach) y pelota. Agregar, arrastrar dentro del área (no se sale de los 15 × 28 m), seleccionar y borrar (tecla Supr o un botón).
- Un solo paso: todo va en `pasos[0].posiciones`. Ids únicos por elemento.
- Guardado automático unos 2 segundos después del último cambio, con "Guardando…", "Guardado" o "No se pudo guardar" (decisión 34). El PUT manda los datos del ejercicio que se cargaron, el dibujo y la versión; con la respuesta se guarda la versión nueva.
- Tests de Vitest: la conversión entre metros y pantalla, agregar, mover y borrar en el modelo del dibujo, el dibujo que se manda al guardar, el guardado automático (con temporizadores falsos), el 409 y el ejercicio que no existe.
- Actualizar `PROJECT_MAP.md` con la ruta, los archivos nuevos y las dependencias.

### Archivos

- `web/package.json` y `web/package-lock.json` (Konva).
- `web/src/main.tsx` (la ruta) y `web/src/paginas/Biblioteca.tsx` (el enlace al editor), con sus tests.
- Páginas y componentes nuevos del editor en `web/src/` (por ejemplo, `paginas/Editor.tsx` y una carpeta `editor/` con el modelo del dibujo, la cancha y la paleta), con sus tests.
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- Desde la biblioteca se abre un ejercicio, se agregan, mueven y borran jugadoras y pelotas en la cancha, y los cambios se guardan solos y siguen ahí al recargar.
- Un guardado con una versión vieja avisa en lugar de pisar los cambios.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Los demás materiales (T10), las marcas (T11), los pasos y la animación (T12), y deshacer, duplicar, rotar, grilla y atajos (T13).
- Editar los datos del ejercicio desde el editor (se editan en la biblioteca), la edición táctil (decisión 36) y el uso sin conexión.
- Cambios en la API, salvo un error que aparezca al usarla.

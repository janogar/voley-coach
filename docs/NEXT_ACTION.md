# Próxima acción

La próxima sesión empieza acá.

## T19. Calendario en la web

Quinta tarea del paso 3. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 3: tareas"). Esta tarea hace la pantalla del calendario sobre la API de T18; el armado con los bloques llega en T20.

### Qué hacer

- Leer las decisiones 10, 37, 42 y 44, en `diseno.md` la sección 3 (pantallas), y en `PROJECT_MAP.md` los endpoints de `/api/entrenamientos` y `/api/equipos`.
- Ítem "Calendario" en el menú, después de "Inicio", con la ruta `/calendario` dentro de `Marco`.
- **Calendario**, con una grilla propia, sin librerías nuevas (decisión 44):
  - vista por semana y por mes, con botones para ir a la anterior, a la siguiente y a hoy. La semana empieza el lunes, y el día de hoy se distingue;
  - pide a la API solo las fechas que se ven, también los días de otro mes que completan la grilla;
  - cada entrenamiento muestra la hora, si tiene, el equipo y el objetivo, en el orden que manda la API. Los cancelados se ven y llevan una etiqueta "Cancelado";
  - filtro por equipo, que se resuelve en la web. Incluye los equipos archivados, porque pueden tener entrenamientos.
- **Acciones:**
  - crear, desde un botón o desde un día, que deja puesta esa fecha;
  - duplicar, eligiendo fecha y equipo (el mismo equipo viene elegido);
  - cancelar y reactivar;
  - borrar con confirmación, que avisa que es definitivo y que se borran también sus bloques.
- **Formulario de crear** en una ventana, como los de equipos, con los límites de la API: equipo y fecha obligatorios, hora opcional y objetivo opcional de hasta 500 caracteres. Para crear y duplicar se ofrecen los equipos sin archivar. Si no hay ninguno, un aviso con un enlace a Equipos.
- Las fechas se manejan como `AAAA-MM-DD` en hora local, sin pasar por UTC, para que ningún entrenamiento cambie de día.
- Carga, error con "Reintentar" y errores de las acciones, como en `Equipos`. Si una acción falla, además del error se recarga el calendario.
- Tests de Vitest con `apiFalsa.ts`: las dos vistas y el cambio de fechas (con el rango que se pide), el paso de mes y de año, el filtro, crear, duplicar, cancelar, reactivar, borrar con confirmación y los errores. Las funciones de fechas, con sus propios tests.
- Actualizar `PROJECT_MAP.md` con la ruta, la página y la carpeta nueva.

### Archivos

- `web/src/main.tsx` (ruta) y `web/src/Marco.tsx` (menú), con `Marco.test.tsx`.
- `web/src/paginas/`: `Calendario.tsx`, con su test.
- `web/src/entrenamientos/`: `tipos.ts`, las funciones de fechas con su test, y las ventanas para crear y duplicar.
- El patrón a seguir es el de equipos: `paginas/Equipos.tsx`, `paginas/Equipos.test.tsx` y `equipos/`.
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- Desde el menú se llega al calendario, y se ven los entrenamientos por semana y por mes, con el filtro por equipo.
- Se puede crear, duplicar, cancelar, reactivar y borrar un entrenamiento desde la pantalla; el borrado pide confirmación.
- Los errores de la API se ven en la pantalla.
- No hay dependencias nuevas en `web/package.json`.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Cambios en el backend.
- La pantalla de armado: bloques, tiempo total, materiales y cambiar fecha, hora u objetivo de un entrenamiento ya creado (T20).
- Nombres de las jugadoras en los bloques (T21) y el inicio (T22).
- Mover entrenamientos arrastrando, entrenamientos que se repiten solos y plantillas.
- Estado "realizado" y el registro (paso 5).

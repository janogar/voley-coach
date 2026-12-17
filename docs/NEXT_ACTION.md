# Próxima acción

La próxima sesión empieza acá.

## T8. Biblioteca en la web

Tercera tarea del paso 2. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 2: tareas"). Esta tarea hace la pantalla de la biblioteca sobre la API de T7; el editor (la cancha) llega en T9.

### Acordado con el usuario (2026-12-17, en el cierre de T7)

- **Menú:** barra lateral con Inicio y Biblioteca, que en pantallas chicas se esconde detrás de un botón. Cambiar la contraseña y cerrar sesión van en un menú del usuario, arriba a la derecha.
- **Crear y editar los datos:** en una ventana (modal) sobre la lista. La ruta `/ejercicios/:id` queda libre para el editor de T9.
- **Lista:** grilla de tarjetas con nombre, objetivo, nivel, cantidad de jugadoras, materiales y duración.
- **Filtro de jugadoras:** "hasta N": los ejercicios que necesitan N jugadoras o menos.
- **Filtro de material:** se eligen varios y se muestran los ejercicios que usan todos los elegidos.

### Qué hacer

- Leer las decisiones 32, 34, 35 y 36, en `diseno.md` la sección 3 (pantallas) y en `PROJECT_MAP.md` los endpoints de `/api/ejercicios`.
- Menú de la app, como dice "Acordado con el usuario".
- Biblioteca en `/ejercicios`: la lista de `GET /api/ejercicios`, con búsqueda de texto (nombre, descripción y etiquetas) y filtros por objetivo, nivel, cantidad de jugadoras y material, todos en la web.
- Crear un ejercicio (nombre, objetivo, nivel, descripción, duración y etiquetas), editar sus datos, duplicarlo y borrarlo con confirmación (decisión 35). Los objetivos, niveles y materiales se muestran en español con tildes.
- Al editar, mandar el número de versión; con un 409, avisar y volver a cargar el ejercicio (decisión 34). El PUT sin dibujo conserva el que había.
- `pedir` (`web/src/api/cliente.ts`) hoy solo acepta GET y POST: agregar PUT y DELETE.
- Tests de Vitest de la biblioteca, con `apiFalsa.ts`: lista, búsqueda, cada filtro, crear, editar, el 409, duplicar y borrar.
- Actualizar `PROJECT_MAP.md` con las rutas y los archivos nuevos de la web.

### Archivos

- `web/src/main.tsx` (rutas y menú), `web/src/Inicio.tsx`.
- `web/src/api/cliente.ts` y su test.
- Páginas y componentes nuevos de la biblioteca en `web/src/` (por ejemplo, `paginas/Biblioteca.tsx` y una carpeta `ejercicios/` con los tipos y las etiquetas en español), con sus tests.
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- Desde el menú se llega a la biblioteca, y ahí se puede buscar, filtrar, crear, editar los datos, duplicar y borrar ejercicios.
- Una versión vieja muestra el aviso en lugar de pisar los cambios.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- La cancha, Konva y el editor del dibujo (T9 en adelante).
- Miniaturas en la biblioteca, compartir ejercicios y uso sin conexión.
- Cambios en la API, salvo un error que aparezca al usarla.

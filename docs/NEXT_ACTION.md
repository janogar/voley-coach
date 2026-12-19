# Próxima acción

La próxima sesión empieza acá.

## T20. Armado del entrenamiento

Sexta tarea del paso 3. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 3: tareas"). Esta tarea hace la pantalla donde se arma un entrenamiento con sus bloques, sobre la API de T18; los nombres de las jugadoras llegan en T21.

### Qué hacer

- Leer las decisiones 34, 39, 40, 42, 43 y 44, en `diseno.md` las secciones 3 (pantallas) y 6 (modelo de datos), y en `PROJECT_MAP.md` los endpoints de `/api/entrenamientos` y `/api/ejercicios`.
- **Página** `/entrenamientos/:id`, dentro de `Marco`. Se abre con "Abrir", primera opción del menú de cada entrenamiento en el calendario, y tiene un enlace para volver al calendario. El menú lateral marca "Calendario" como activo.
- **Datos:** muestra el equipo, que no se cambia (decisión 42), y si está cancelado. Se editan la fecha (obligatoria), la hora (opcional) y el objetivo (opcional, hasta 500 caracteres).
- **Bloques:**
  - agregar desde la biblioteca, en una ventana con la búsqueda y los filtros que ya existen (`ejercicios/filtrar.ts`);
  - agregar uno libre, con título obligatorio de hasta 100 caracteres;
  - cambiar la duración (entera, de 1 a 180 minutos, opcional) y las notas (hasta 4000 caracteres), y el título solo en los libres. El dibujo no se edita acá (decisión 40);
  - subir, bajar y quitar con botones (decisión 44);
  - "Actualizar desde la biblioteca" en los que salen de un ejercicio que todavía existe (`ejercicioId` no es null). Antes se guarda lo pendiente, porque lleva número de versión.
- **Tiempo total:** la suma de las duraciones, con un aviso si hay bloques sin duración.
- **Materiales** (decisión 43): de cada uno, la cantidad máxima que pide un solo bloque. La lista `materiales` de la copia trae solo los tipos: la cantidad se cuenta en los elementos de su dibujo.
- **Guardado automático**, como el del editor (decisión 34): unos 2 segundos después del último cambio, con "Guardando…", "Guardado" o "No se pudo guardar" y un botón para reintentar. Con un 409, avisa y ofrece cargar la versión guardada, sin pisar nada. A tener en cuenta:
  - el `PUT` manda todo junto, y el bloque que falta en la lista se borra;
  - un bloque nuevo va sin id; al volver la respuesta hay que tomar su id, o el guardado siguiente lo crea de nuevo. Lo que se cambió mientras se guardaba no se pierde;
  - un ejercicio agregado sin duración toma la del ejercicio;
  - un dato inválido (fecha vacía, bloque libre sin título, duración fuera de rango) se marca en la pantalla y no se manda;
  - al salir de la página hacia otra de la web con cambios válidos sin guardar, se guardan en ese momento. Esto no se copia del editor, que hoy cancela el guardado pendiente y pierde el último cambio.
- Carga, error con "Reintentar" y "no encontrado", como en `Equipo`.
- Tests de Vitest con `apiFalsa.ts`: carga y errores, editar los datos, agregar los dos tipos de bloque, ordenar, quitar, actualizar desde la biblioteca, guardado automático (también los ids de los bloques nuevos y los cambios durante un guardado), datos inválidos y 409. El tiempo total y los materiales, con sus propios tests.
- Actualizar `PROJECT_MAP.md` con la ruta, la página y los archivos nuevos.

### Archivos

- `web/src/main.tsx` (ruta) y `web/src/Marco.tsx` (que "Calendario" quede activo), con `Marco.test.tsx`.
- `web/src/paginas/`: `Entrenamiento.tsx`, con su test, y `Calendario.tsx` con el suyo, solo para "Abrir".
- `web/src/entrenamientos/`: los tipos del entrenamiento completo y de los bloques en `tipos.ts`, las funciones de tiempo total y materiales con su test, y la ventana para elegir un ejercicio.
- Los patrones a seguir: el guardado automático de `paginas/Editor.tsx`, la lista de `paginas/Biblioteca.tsx` y la página de detalle `paginas/Equipo.tsx`. Se leen, no se cambian.
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- Desde el calendario se abre un entrenamiento, y se pueden cambiar su fecha, hora y objetivo.
- Se pueden agregar bloques de la biblioteca y libres, ordenarlos, editarlos, quitarlos y actualizarlos desde la biblioteca.
- Se ven el tiempo total y los materiales con su cantidad.
- Todo se guarda solo, sin duplicar bloques, y un 409 avisa en lugar de pisar los cambios.
- No hay dependencias nuevas en `web/package.json`.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Cambios en el backend.
- Nombres de las jugadoras en los bloques y ver la animación del bloque (T21), y el inicio (T22).
- Editar el dibujo dentro del entrenamiento.
- Ordenar arrastrando, plantillas y entrenamientos que se repiten solos.
- Modo cancha (paso 4), y estado "realizado", tiempos reales y registro (paso 5).

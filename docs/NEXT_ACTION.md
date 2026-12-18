# Próxima acción

La próxima sesión empieza acá.

## T17. Equipos en la web

Tercera tarea del paso 3. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 3: tareas"). Esta tarea hace las pantallas de equipos y plantel sobre la API de T16; los entrenamientos empiezan en T18.

### Qué hacer

- Leer las decisiones 10, 37 y 38, en `diseno.md` la sección 8 (datos de las jugadoras), y en `PROJECT_MAP.md` los endpoints de `/api/equipos`.
- Ítem "Equipos" en el menú, después de "Biblioteca", con las rutas `/equipos` (lista) y `/equipos/:id` (plantel), las dos dentro de `Marco`.
- **Lista de equipos:**
  - cada equipo muestra nombre, categoría, temporada y cantidad de jugadoras activas, en el orden que manda la API;
  - los archivados no se ven hasta marcar "Mostrar archivados", y ahí llevan una etiqueta "Archivado";
  - acciones: abrir, crear, editar, archivar o desarchivar, y borrar con confirmación. La confirmación avisa que es definitivo y que se borran también sus jugadoras.
- **Plantel:**
  - datos del equipo y sus jugadoras, con nombre, número y puesto en español (armadora, central, punta, opuesta, líbero);
  - las dadas de baja no se ven hasta marcar "Mostrar dadas de baja", y ahí llevan una etiqueta "De baja";
  - acciones: agregar, editar, dar de baja o de alta, y borrar con confirmación;
  - si el equipo no existe o es de otro usuario (404), un aviso con un enlace para volver a la lista.
- **Formularios** en una ventana, como el de ejercicios, con los límites de la API: en el equipo, nombre obligatorio (100), categoría (50) y temporada (20); en la jugadora, nombre obligatorio (100), número opcional de 0 a 99 y puesto opcional. Un número repetido se acepta sin aviso.
- Carga, lista vacía, error con "Reintentar" y errores de las acciones, como en `Biblioteca`. Si una acción falla, además del error se recarga la lista.
- Tests de Vitest con `apiFalsa.ts`: lista, plantel, formularios, archivar, baja, borrado con confirmación, los dos filtros y los errores.
- Actualizar `PROJECT_MAP.md` con las rutas, las páginas y la carpeta nueva.

### Archivos

- `web/src/main.tsx` (rutas) y `web/src/Marco.tsx` (menú), con `Marco.test.tsx`.
- `web/src/paginas/`: `Equipos.tsx` y `Equipo.tsx`, con sus tests.
- `web/src/equipos/`: `tipos.ts`, `textos.ts` (puestos en español), `FormularioEquipo.tsx` y `FormularioJugadora.tsx`.
- El patrón a seguir es el de la biblioteca: `paginas/Biblioteca.tsx`, `paginas/Biblioteca.test.tsx` y `ejercicios/`.
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- Desde el menú se llega a los equipos, y se puede hacer todo lo de "Qué hacer" con los equipos y con las jugadoras.
- Archivar y dar de baja se revierten desde la pantalla; los dos borrados piden confirmación.
- Los errores de la API se ven en la pantalla.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Cambios en el backend.
- Entrenamientos, calendario y asignación de nombres (T18 a T21), y el inicio (T22).
- Búsqueda de equipos o jugadoras, e importar o exportar el plantel.
- Otros datos de las jugadoras, como fecha de nacimiento, contacto o datos médicos.

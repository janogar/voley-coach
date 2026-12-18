# Próxima acción

La próxima sesión empieza acá.

## T16. Equipos y jugadoras en la API

Segunda tarea del paso 3. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 3: tareas"). Esta tarea hace la parte del backend de los equipos: la web la usa desde T17 y los entrenamientos desde T18.

### Qué hacer

- Leer las decisiones 2, 10, 37 y 38, y en `diseno.md` las secciones 6 (modelo de datos) y 8 (datos de las jugadoras).
- Migración `V4__equipos.sql` con dos tablas:
  - `equipo`: dueño (usuario), nombre, categoría, temporada, archivado y fecha de creación;
  - `jugadora`: equipo, nombre, número, puesto, activa y fecha de creación. Al borrar un equipo se borran sus jugadoras.
- Datos del equipo: nombre obligatorio, hasta 100 caracteres; categoría opcional, hasta 50; temporada opcional, hasta 20. Se crea sin archivar.
- Datos de la jugadora (decisión 38): nombre obligatorio, hasta 100 caracteres; número opcional, de 0 a 99, que se puede repetir en el equipo; puesto opcional: `ARMADORA`, `CENTRAL`, `PUNTA`, `OPUESTA` o `LIBERO`. Se crea activa.
- Endpoints, para cualquier usuario con sesión (con la contraseña temporal sin cambiar dan 403, como el resto):
  - `GET /api/equipos`: los equipos del usuario, también los archivados, por nombre y con la cantidad de jugadoras activas.
  - `GET /api/equipos/{id}`: el equipo con sus jugadoras, también las dadas de baja, por nombre.
  - `POST /api/equipos`: crea y responde 201.
  - `PUT /api/equipos/{id}`: modifica nombre, categoría y temporada.
  - `POST /api/equipos/{id}/archivar` y `/desarchivar`.
  - `DELETE /api/equipos/{id}`: borrado definitivo, 204.
  - `POST /api/equipos/{id}/jugadoras`: crea y responde 201.
  - `PUT /api/equipos/{id}/jugadoras/{jugadoraId}`: modifica nombre, número y puesto.
  - `POST /api/equipos/{id}/jugadoras/{jugadoraId}/baja` y `/alta`.
  - `DELETE /api/equipos/{id}/jugadoras/{jugadoraId}`: borrado definitivo, 204.
- Un equipo de otro usuario, o que no existe, da 404 en todos los endpoints; también una jugadora que no es de ese equipo. Cada consulta filtra por el dueño.
- Sin número de versión: si dos dispositivos cambian el mismo equipo o jugadora, queda el último cambio.
- Tests de la API con `ApiTest`: cada endpoint, los 404 (equipo de otro usuario y jugadora de otro equipo), los 400 de los datos, el número repetido permitido y el borrado del equipo con sus jugadoras.
- Actualizar `PROJECT_MAP.md` con la migración, los paquetes y los endpoints nuevos.

### Archivos

- `src/main/resources/db/migration/V4__equipos.sql`.
- En `src/main/java/com/voleycoach/`: `Equipo`, `Jugadora` y `Puesto` en `model/`, sus repositorios en `repository/`, el servicio en `service/`, el controlador en `controller/` y los cuerpos en `dto/`. El patrón a seguir es el de los ejercicios (`EjercicioService`, `EjercicioController` y `EjercicioRepository`).
- Los tests en `src/test/java/com/voleycoach/controller/`.
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- Los endpoints funcionan como dice "Qué hacer" y solo dejan ver y cambiar los equipos y las jugadoras propios.
- Archivar y dar de baja se pueden revertir y no borran datos.
- Los datos inválidos dan 400.
- `./mvnw clean test` pasa en verde.

### Fuera de alcance

- Cualquier cambio en `web/` (T17).
- Entrenamientos, bloques y asignación de nombres (T18 a T21). Impedir el borrado de lo que ya se usó (decisión 37) se agrega en T18 para los equipos y en T21 para las jugadoras, cuando exista con qué usarlos.
- Búsqueda, filtros o paginado en el backend.
- Otros datos de las jugadoras, como fecha de nacimiento, contacto o datos médicos.

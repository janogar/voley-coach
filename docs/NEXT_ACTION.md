# Próxima acción

La próxima sesión empieza acá.

## T18. Entrenamientos en la API

Cuarta tarea del paso 3. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 3: tareas"). Esta tarea hace la parte del backend de los entrenamientos: el calendario la usa desde T19 y el armado desde T20.

### Qué hacer

- Leer las decisiones 2, 34, 35, 37, 39, 40, 42 y 43, y en `diseno.md` la sección 6 (modelo de datos).
- Migración `V5__entrenamientos.sql` con dos tablas:
  - `entrenamiento`: equipo, fecha, hora, objetivo, estado, versión y fechas de creación y de último cambio. El dueño es el del equipo. La base no deja borrar un equipo con entrenamientos;
  - `bloque`: entrenamiento, orden, tipo (con ejercicio o libre), título, duración prevista, notas, la copia del ejercicio (con su dibujo) y el ejercicio de origen. Al borrar un entrenamiento se borran sus bloques; al borrar un ejercicio de la biblioteca, el bloque conserva la copia y queda sin origen.
- Datos del entrenamiento (decisión 42): equipo y fecha obligatorios, hora opcional y objetivo opcional en texto libre, hasta 500 caracteres. Puede haber varios el mismo día. Se crea `PLANIFICADO`, sin bloques. El equipo no se cambia después.
- Datos del bloque (decisiones 39 y 40):
  - con ejercicio: el servidor copia el ejercicio de la biblioteca al agregarlo; después solo se cambian la duración y las notas;
  - libre: título obligatorio, hasta 100 caracteres, sin dibujo;
  - en los dos, duración opcional de 1 a 180 minutos (al agregar un ejercicio, la del ejercicio si no se manda otra) y notas opcionales, hasta 4000 caracteres.
- Endpoints, para cualquier usuario con sesión (con la contraseña temporal sin cambiar dan 403, como el resto):
  - `GET /api/entrenamientos?desde=&hasta=`: los del usuario entre esas dos fechas, inclusive, también los cancelados, por fecha y hora, sin los bloques. El filtro por equipo lo hace la web.
  - `GET /api/entrenamientos/{id}`: el entrenamiento con sus bloques en orden, con la copia del ejercicio y el número de versión.
  - `POST /api/entrenamientos`: crea y responde 201.
  - `PUT /api/entrenamientos/{id}`: guarda fecha, hora, objetivo y la lista completa de bloques en orden, con el número de versión. Los bloques que ya existían van con su id y conservan su copia; los nuevos van sin id; los que no están se borran. Si la versión no coincide, 409. Responde con la versión nueva.
  - `POST /api/entrenamientos/{id}/bloques/{bloqueId}/actualizar`: reemplaza la copia por el ejercicio actual de la biblioteca y conserva la duración y las notas (decisión 40). Lleva el número de versión, con 409 si no coincide. Si el bloque es libre o el ejercicio ya no existe, responde con un error que lo explica.
  - `POST /api/entrenamientos/{id}/duplicar`: recibe fecha y equipo, y crea otro `PLANIFICADO` con la misma hora, el mismo objetivo y una copia de los bloques (201).
  - `POST /api/entrenamientos/{id}/cancelar` y `/reactivar`: cambian el estado sin borrar datos.
  - `DELETE /api/entrenamientos/{id}`: borrado definitivo, 204.
- Un entrenamiento, un equipo o un ejercicio de otro usuario, o que no existe, da 404; también un bloque que no es de ese entrenamiento. Cada consulta filtra por el dueño.
- `DELETE /api/equipos/{id}` de un equipo con entrenamientos, aunque estén cancelados, da 409 con un mensaje que propone archivarlo (decisión 37). La web ya muestra el mensaje de la API.
- Tests de la API con `ApiTest`: cada endpoint, los 404, los 400 de los datos, los 409 de versión, el orden de los bloques, la copia que no cambia al editar o borrar el ejercicio, "actualizar", duplicar al mismo equipo y a otro, y el borrado del equipo con y sin entrenamientos.
- Actualizar `PROJECT_MAP.md` con la migración, los paquetes y los endpoints nuevos.

### Archivos

- `src/main/resources/db/migration/V5__entrenamientos.sql`.
- En `src/main/java/com/voleycoach/`: las entidades y los enums en `model/`, los repositorios en `repository/`, el servicio en `service/`, el controlador en `controller/` y los cuerpos en `dto/`. Los patrones a seguir son `EjercicioService` (versión y 409, dibujo en `jsonb`) y `EquipoService` (dueño y elementos de una lista propia).
- `service/EquipoService.java` (el 409 al borrar) y, si hace falta para ese error, `controller/ApiExceptionHandler.java`.
- Los tests en `src/test/java/com/voleycoach/controller/`.
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- Los endpoints funcionan como dice "Qué hacer" y solo dejan ver y cambiar los entrenamientos propios.
- Editar o borrar un ejercicio de la biblioteca no cambia los bloques que ya lo usaban.
- Guardar con una versión vieja da 409 y no pisa nada.
- Un equipo con entrenamientos no se puede borrar, y uno sin entrenamientos sí.
- `./mvnw clean test` pasa en verde.

### Fuera de alcance

- Cualquier cambio en `web/` (T19 y T20).
- Asignar nombres a las jugadoras de un bloque e impedir que se borre una jugadora asignada (T21).
- Estado "realizado", tiempos reales, asistencia y notas del registro (paso 5).
- Entrenamientos que se repiten solos y plantillas.
- El cálculo del tiempo total y de los materiales del entrenamiento (T20).

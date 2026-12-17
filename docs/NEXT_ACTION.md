# Próxima acción

La próxima sesión empieza acá.

## T7. Ejercicios en la API

Segunda tarea del paso 2. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 2: tareas"). Esta tarea hace la parte del backend de la biblioteca: la web la usa desde T8 y el editor desde T9.

### Qué hacer

- Leer las decisiones 2, 32, 33, 34 y 35, y en `diseno.md` la sección 6 (modelo de datos y formato del dibujo).
- Migración `V3__ejercicios.sql` con la tabla `ejercicio`: dueño (usuario), nombre, objetivo, descripción, nivel, duración en minutos, etiquetas, dibujo en `jsonb`, cantidad de jugadoras, materiales, número de versión y fechas de creación y de último cambio.
- Datos del ejercicio:
  - nombre obligatorio, hasta 100 caracteres;
  - objetivo obligatorio: `SAQUE`, `RECEPCION`, `ARMADO`, `ATAQUE`, `BLOQUEO`, `DEFENSA`, `TRANSICION`, `JUEGO` o `FISICO`;
  - nivel obligatorio: `INICIAL`, `INTERMEDIO` o `AVANZADO`;
  - descripción opcional, hasta 4000 caracteres; duración opcional, de 1 a 180 minutos; hasta 10 etiquetas de hasta 30 caracteres.
- Control liviano del dibujo (decisión 33), con 400 si falla:
  - `version` igual a 1 y como mucho 512 KB;
  - `elementos` con `id` único y `tipo` conocido: `jugadora`, `pelota`, `carrito`, `cono`, `aro`, `aroBasquet`, `varilla`, `tape`, `flecha`, `zona` o `texto`;
  - al menos un paso, y las claves de `posiciones` son ids de `elementos`.
- Al guardar, el backend calcula del dibujo (decisión 32):
  - cantidad de jugadoras: los elementos `jugadora` cuyo puesto no es `coach`;
  - materiales: los tipos `pelota`, `carrito`, `cono`, `aro`, `aroBasquet`, `varilla` y `tape` que aparecen, sin repetir.
- Endpoints, para cualquier usuario con sesión (con la contraseña temporal sin cambiar dan 403, como el resto):
  - `GET /api/ejercicios`: los ejercicios del usuario, del último cambio al más viejo, sin el dibujo. Sin paginar ni filtrar: la búsqueda y los filtros los hace la web en T8.
  - `GET /api/ejercicios/{id}`: el ejercicio completo, con el dibujo y el número de versión.
  - `POST /api/ejercicios`: crea y responde 201. Si no viene dibujo, guarda uno vacío: versión 1, sin elementos y un paso sin posiciones.
  - `PUT /api/ejercicios/{id}`: modifica. Trae el número de versión; si no coincide con el guardado, 409 (decisión 34). Responde con la versión nueva.
  - `POST /api/ejercicios/{id}/duplicar`: copia con el nombre "<nombre> (copia)", recortado si pasa de 100 caracteres.
  - `DELETE /api/ejercicios/{id}`: borrado definitivo, 204 (decisión 35).
- Un ejercicio de otro usuario, o que no existe, da 404 en todos los endpoints. Cada consulta filtra por el dueño.
- Tests de la API con `ApiTest`: cada endpoint, el 404 con el ejercicio de otro usuario, el 409, los 400 del dibujo y de los datos, y el cálculo de jugadoras y materiales.
- Actualizar `PROJECT_MAP.md` con la migración, los paquetes y los endpoints nuevos.

### Archivos

- `src/main/resources/db/migration/V3__ejercicios.sql`.
- En `src/main/java/com/voleycoach/`: el modelo del ejercicio y sus enums en `model/`, su repositorio en `repository/`, el servicio (con el control del dibujo) en `service/`, el controlador en `controller/` y los cuerpos en `dto/`. Si hace falta, el manejo del 409 en `ApiExceptionHandler`.
- Los tests en `src/test/java/com/voleycoach/` (`controller/` y, si el control del dibujo queda en su propia clase, `service/`).
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- Los seis endpoints funcionan como dice "Qué hacer" y solo dejan ver y cambiar los ejercicios propios.
- Un dibujo inválido da 400, una versión vieja da 409, y la lista trae la cantidad de jugadoras y los materiales calculados.
- `./mvnw clean test` pasa en verde.

### Fuera de alcance

- Cualquier cambio en `web/`, también Konva (T8 y T9).
- Búsqueda, filtros o paginado en el backend.
- Controlar la forma de cada elemento del dibujo (colores, tamaños, coordenadas): eso lo hace la web (decisión 33).
- Equipos, entrenamientos, bloques y compartir ejercicios entre coaches.

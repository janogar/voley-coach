# Próxima acción

La próxima sesión empieza acá.

## T51. Miniatura en la API

Tercera tarea del paso 7. Cada ejercicio guarda una versión reducida de su dibujo (`miniatura`), calculada al guardar, y la lista la devuelve. Una migración completa los ejercicios que ya existen (decisión 68).

### Qué hacer

- Crear migración Flyway `V8__miniatura_ejercicio.sql` que agregue la columna `miniatura` (`jsonb`) en `ejercicio` y complete los ejercicios ya existentes a partir de su `dibujo` con las posiciones iniciales y las flechas del primer movimiento (decisión 68).
- Calcular la `miniatura` al guardar (crear y actualizar) en `ControlDibujo` y `EjercicioService`, y persistirla en `Ejercicio`.
- Incluir `miniatura` en `EjercicioResumenResponse` y en la consulta de lista de `EjercicioRepository` (sin devolver el `dibujo` completo).
- Agregar y actualizar tests en `EjercicioServiceTest` y `EjercicioControllerTest` (migración sobre ejercicios existentes, cálculo con y sin movimientos, creación/edición y lista `GET /api/ejercicios`), y correr `./mvnw clean test` (requiere Docker).

### Archivos

- `src/main/resources/db/migration/V8__miniatura_ejercicio.sql`
- `src/main/java/com/voleycoach/model/Ejercicio.java`
- `src/main/java/com/voleycoach/service/ControlDibujo.java`
- `src/main/java/com/voleycoach/service/EjercicioService.java`
- `src/main/java/com/voleycoach/repository/EjercicioRepository.java`
- `src/main/java/com/voleycoach/dto/EjercicioResumenResponse.java`
- `src/test/java/com/voleycoach/service/EjercicioServiceTest.java`
- `src/test/java/com/voleycoach/controller/EjercicioControllerTest.java`

### Terminado cuando

- La migración `V8__miniatura_ejercicio.sql` agrega `miniatura` en `ejercicio` y rellena los ejercicios existentes respetando la decisión 68 (posiciones iniciales + flechas del primer movimiento).
- Al crear o actualizar un ejercicio, la API calcula y guarda `miniatura`, y `GET /api/ejercicios` la devuelve en cada ítem del resumen sin devolver el `dibujo` completo.
- `./mvnw clean test` pasa en verde.

### Fuera de alcance

- Renderizado de miniaturas y tipos en `web/` (biblioteca, selector, armado e inicio: T52 a T54).
- Despliegue al servidor (T55).

### Verificación pendiente

- En T48 quedaron salteadas por decisión del usuario la prueba real de PWA instalada en modo avión (`sw.js` + registro sin conexión) y un reinicio en vivo del servidor; se pueden retomar en T55 o cuando el usuario quiera.
- La revisión visual manual en navegador/tablet (incluyendo el safe area en iOS del menú inferior de T50) queda para T55 o cuando el usuario pruebe.

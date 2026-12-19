# Próxima acción

La próxima sesión empieza acá.

## T21. Nombres reales en los bloques y animación

Séptima tarea del paso 3. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 3: tareas"). Esta tarea permite asignar jugadoras del equipo a los círculos del ejercicio de un bloque y ver su animación con esos nombres. Toca la API y la web.

### Qué hacer

- Leer las decisiones 9, 34, 37, 40, 41 y 42, en `diseno.md` las secciones 6 (modelo de datos) y 8 (datos de las jugadoras), y en `PROJECT_MAP.md` los endpoints de `/api/entrenamientos` y `/api/equipos`.
- **Base de datos:** migración `V6` con las asignaciones de cada bloque: el id del elemento del dibujo y la jugadora. Se borran con su bloque. La base no deja borrar una jugadora asignada.
- **API de entrenamientos:**
  - cada bloque devuelve sus asignaciones con el id del elemento, y el id y el nombre de la jugadora. Una jugadora dada de baja después de asignarla se sigue viendo;
  - el `PUT` recibe las asignaciones de cada bloque junto con el resto, con el mismo número de versión;
  - se controla que el elemento sea una jugadora del dibujo de la copia (el coach no lleva nombre), que la jugadora sea del equipo del entrenamiento y que nadie se repita en el bloque. Un bloque libre no lleva asignaciones. Asignar de nuevo a alguien dado de baja no se permite, pero conservar una asignación que ya estaba sí;
  - "Actualizar desde la biblioteca" conserva las asignaciones de los elementos que siguen siendo jugadoras en el dibujo nuevo y quita las demás;
  - duplicar copia las asignaciones si el equipo es el mismo y las quita si es otro (decisión 42).
- **API de equipos:** borrar una jugadora asignada en algún bloque, aunque el entrenamiento esté cancelado, da 409 con un mensaje que sugiere darla de baja (decisión 37), como ya pasa con un equipo con entrenamientos.
- **Web, asignar:** en cada bloque con ejercicio de `Entrenamiento`, una lista con las jugadoras del dibujo y, para cada una, un selector con las activas del equipo, primero las del mismo puesto, y la opción de dejarla sin nombre. Las que ya están en otro círculo del bloque no se ofrecen. Se guarda con el guardado automático que ya existe. A tener en cuenta:
  - un ejercicio recién agregado no tiene dibujo hasta que se guarda, así que los nombres se asignan después;
  - lo asignado durante un guardado no se pierde (`fusionar`, en `armado.ts`), y la respuesta de "Actualizar desde la biblioteca" puede traer menos asignaciones;
  - los puestos del dibujo van en minúscula (`armadora`) y los del plantel en mayúscula (`ARMADORA`).
- **Web, animación:** un botón en el bloque con ejercicio abre una ventana con la cancha y el dibujo de la copia, con reproducir y pausar, sin poder editar nada (decisión 40). El nombre se ve debajo del círculo (decisión 41). Se reutilizan `Cancha.tsx` y `animacion.ts`; en el editor la cancha se sigue viendo igual que hoy.
- Tests del backend: asignar, cambiar y quitar, cada dato inválido, actualizar, duplicar al mismo equipo y a otro, el 409 al borrar una jugadora y los datos de otro usuario. Tests de Vitest: orden y opciones del selector, guardado de las asignaciones (también durante un guardado), la ventana de la animación y los nombres en la cancha.
- Actualizar `PROJECT_MAP.md` con la migración, los cambios de la API y los archivos nuevos.

### Archivos

- `src/main/resources/db/migration/`: `V6`, con un nombre que diga qué agrega.
- `src/main/java/com/voleycoach/`: en `model/`, `Bloque` y la asignación; en `dto/`, `BloqueRequest`, `BloqueResponse` y el cuerpo de la asignación; en `service/`, `EntrenamientoService` y `EquipoService` (solo borrar una jugadora); y el repositorio que haga falta.
- `src/test/java/com/voleycoach/controller/`: `EntrenamientoControllerTest` y `EquipoControllerTest`.
- `web/src/entrenamientos/`: `tipos.ts`, `armado.ts` con su test, y los componentes nuevos para asignar los nombres y ver la animación.
- `web/src/paginas/Entrenamiento.tsx`, con su test.
- `web/src/editor/Cancha.tsx`, solo para mostrar los nombres de forma opcional. La reproducción de `paginas/Editor.tsx` es el patrón a seguir: se lee, no se cambia. Los tests que usan la cancha reemplazan `react-konva`, como `Editor.test.tsx`.
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- En un bloque con ejercicio se asignan, cambian y quitan nombres del plantel, y se guardan solos.
- El selector muestra solo jugadoras activas, primero las del mismo puesto, y nadie se repite en un bloque; la API también lo controla.
- La animación del bloque se ve en la pantalla del entrenamiento, con los nombres debajo de los círculos.
- Duplicar a otro equipo quita los nombres, y al mismo equipo los conserva.
- Una jugadora asignada en un bloque no se puede borrar (409).
- No hay dependencias nuevas en `web/package.json` ni en `pom.xml`.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Nombres en los ejercicios de la biblioteca o en el editor.
- Asignar nombres automáticamente o copiarlos de un bloque a otro.
- Editar el dibujo dentro del entrenamiento.
- El inicio (T22) y la revisión del paso (T23).
- Modo cancha, pantalla completa y cronómetro (paso 4), y asistencia, notas y tiempos reales (paso 5).

# Próxima acción

La próxima sesión empieza acá.

## T22. Inicio: próximo entrenamiento y accesos rápidos

Octava tarea del paso 3. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 3: tareas"). Hoy el inicio solo saluda; esta tarea le suma el próximo entrenamiento y accesos rápidos. Es solo de la web: usa la API que ya existe.

### Qué hacer

- Leer la decisión 42, en `diseno.md` la sección 3 (pantallas, punto 1) y en `PROJECT_MAP.md` el endpoint `GET /api/entrenamientos?desde=&hasta=`.
- **Próximo entrenamiento:** el primero planificado desde hoy, sin contar los cancelados, buscando hasta un año adelante. La API ya los devuelve por fecha y hora, con los que no tienen hora al final del día. Uno de hoy cuenta todo el día, aunque su hora ya haya pasado. Si ese día hay más de uno, se muestran todos los de ese día.
  - De cada uno: equipo, fecha en texto largo, hora y objetivo si los tiene, y un enlace que lo abre (`/entrenamientos/:id`).
  - Si no hay ninguno, un texto que lo dice y un enlace al calendario para crearlo.
- **Accesos rápidos:** enlaces a Calendario, Biblioteca y Equipos.
- El saludo se sigue viendo como hoy. Si falla la carga de los entrenamientos, se muestra el detalle con un botón para reintentar, sin tapar el saludo ni los accesos rápidos.
- Reutilizar `fechas.ts` (`hoy`, `sumarDias`, `fechaLarga`), `tipos.ts` y `pedir`.
- Tests de Vitest: el próximo entre varios, saltar los cancelados, varios el mismo día, sin hora ni objetivo, sin entrenamientos, el rango pedido a la API, el error con su reintento y los enlaces. Los tests que ya recorren el inicio tienen que responder también el pedido nuevo.
- Actualizar `PROJECT_MAP.md` con lo que muestra el inicio y los archivos nuevos, si los hay.

### Archivos

- `web/src/Inicio.tsx` y `web/src/Inicio.test.tsx`.
- `web/src/entrenamientos/`: un componente para el próximo entrenamiento, con su test, si `Inicio.tsx` queda largo.
- `web/src/sesion/ProveedorSesion.test.tsx`, solo si monta el inicio y necesita la respuesta del pedido nuevo.
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- El inicio muestra el próximo entrenamiento planificado y se abre desde ahí.
- Los cancelados y los de días anteriores no aparecen.
- Sin entrenamientos próximos, lo dice y lleva al calendario.
- Los accesos rápidos llevan a Calendario, Biblioteca y Equipos.
- No hay dependencias nuevas en `web/package.json` ni cambios en la API.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Los últimos entrenamientos realizados (paso 5).
- Crear, duplicar o cancelar entrenamientos desde el inicio.
- Abrir el modo cancha (paso 4).
- La revisión y la prueba a mano del paso (T23).

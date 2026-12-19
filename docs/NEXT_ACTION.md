# Próxima acción

La próxima sesión empieza acá.

## T35. Asistencia y notas por jugadora en la pantalla de registro

Cuarta tarea del paso 5. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 5: tareas"). Suma la sección de asistencia y notas por jugadora a la pantalla de registro con conexión (`/entrenamientos/:id/registro`). El uso sin conexión llega en T36 y T37.

### Qué hacer

- Leer las decisiones 2, 11, 53, 56, 57 y 60.
- En `web/src/paginas/Registro.tsx`:
  - agregar la sección de asistencia y notas por jugadora usando `jugadoras` de `GET /api/entrenamientos/{id}/registro` (activas y dadas de baja que ya tengan datos en ese registro, señalando las dadas de baja);
  - mostrar nombre, número y puesto (cuando los tenga) de cada jugadora;
  - controles de asistencia (`PRESENTE`, `AUSENTE`, `TARDE`) que arrancan sin marcar y permiten desmarcar (volver a `null`);
  - botón **"Todas presentes"** que marca presentes a las jugadoras visibles en la lista;
  - nota individual por jugadora (hasta 2000 caracteres) que se abre y cierra con un toque, indicando cuando ya tiene nota cargada; nunca se muestra en modo cancha;
  - enviar asistencia y notas de las jugadoras en el `PUT /api/entrenamientos/{id}/registro` dentro del mismo guardado automático secuencial, respetando el modo solo lectura cuando el entrenamiento está `CANCELADO` y la recarga en conflicto `409`.
- Tests de Vitest en `web/src/paginas/Registro.test.tsx` cubriendo la lista de jugadoras (activas y dadas de baja con datos), marcar/desmarcar asistencia, botón "Todas presentes", abrir/editar/guardar nota individual (incluyendo validación de 2000 caracteres y recorte), y solo lectura cuando está `CANCELADO`.

### Archivos

- `web/src/paginas/Registro.tsx`.
- `web/src/paginas/Registro.test.tsx`.
- `web/src/equipos/textos.ts` (solo lectura si se reutilizan los nombres de puestos).
- `docs/PROJECT_MAP.md` y `docs/CURRENT_STATE.md` (al cerrar).

### Terminado cuando

- En `/entrenamientos/:id/registro` se listan las jugadoras activas y las dadas de baja con datos en ese registro, se puede marcar y desmarcar asistencia (`Presente`, `Ausente`, `Tarde`) y usar "Todas presentes".
- Cada jugadora permite abrir con un toque su nota individual, editarla y guardarla automáticamente junto con el resto del registro (sin mostrar notas individuales en modo cancha).
- Con el entrenamiento cancelado, asistencia, "Todas presentes" y notas individuales quedan de solo lectura.
- Los tests nuevos y existentes pasan con `./mvnw clean verify` y `npm run lint` sin errores.

### Fuera de alcance

- Uso sin conexión, guardado local, envío pendiente y avisos de offline o choque completo (T36 y T37).
- Tiempos del cronómetro en el registro (T38).
- Últimos realizados en el inicio (T39).
- Cambios en el backend o en `ModoCancha`.

### Verificación pendiente

- Chequeo menor en tablet física cuando el usuario la tenga a mano: sensación táctil del dibujo libre con dedo/lápiz, pantalla completa (Android) y Wake Lock prolongado (T31 se validó en celular por Tailscale HTTPS y en navegador con el servidor apagado).

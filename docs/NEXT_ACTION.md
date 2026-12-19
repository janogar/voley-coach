# Próxima acción

La próxima sesión empieza acá.

## T36. Registro sin conexión

Quinta tarea del paso 5. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 5: tareas"). Permite descargar registros junto con la copia local, guardar cambios del registro en el dispositivo aparte de esa copia cuando no hay red (o antes de enviar), enviarlos automáticamente al volver la conexión y abrir el registro también desde `ModoCancha` y `VistaOffline`. Los avisos visibles de cambios sin enviar, la confirmación al cerrar sesión con pendientes y la resolución completa de choque entre dispositivos llegan en T37.

### Qué hacer

- Leer las decisiones 2, 49, 50, 51, 53, 59 y 60.
- En `web/src/offline/copiaLocal.ts` (y `web/src/offline/sincronizar.ts`, `web/src/offline/contexto.ts`):
  - ampliar la copia local (IndexedDB) para guardar también los registros descargados de los entrenamientos planificados de los próximos 14 días, los realizados de hoy y los que tengan cambios sin enviar aunque sean de días anteriores (decisión 59);
  - guardar los cambios pendientes del registro en un almacén aparte de la copia local por usuario, para que una descarga posterior no los pise, preservando el borrador y el `realizado` objetivo;
  - ocultar la copia y los pendientes si vence la sesión, y borrarlos si cierra sesión o entra otra persona (decisiones 51 y 59);
  - enviar los registros pendientes en orden al volver la conexión (y al abrir/volver a la app con red), actualizando la copia local cuando el servidor acepta y conservando el pendiente si falla por red o marcando choque si responde `409` (para T37).
- En `web/src/sesion/RequiereSesion.tsx` y `web/src/sesion/ProveedorSesion.tsx`:
  - permitir acceder a `/entrenamientos/:id/registro` también en `modo-offline`;
  - coordinar el envío automático de registros pendientes al recuperar la red / volver a la app.
- En `web/src/paginas/Registro.tsx`:
  - guardar cada cambio primero en el dispositivo y enviar a la API cuando haya red; en `modo-offline` o ante fallo de red, cargar desde la copia local + cambios pendientes sin perder edición y mantener el guardado local;
  - conservar el comportamiento de solo lectura en `CANCELADO` y la recarga en `409`.
- En `web/src/paginas/ModoCancha.tsx` y `web/src/offline/VistaOffline.tsx`:
  - agregar acceso directo para abrir `/entrenamientos/:id/registro` desde el modo cancha y desde cada entrenamiento en la lista sin conexión (sin mostrar notas individuales dentro de `ModoCancha`).
- Tests de Vitest cubriendo almacenamiento separado de copia local y cambios pendientes, retención de realizados de hoy y entrenamientos con pendientes de días anteriores, borrado al cambiar de usuario, carga/edición offline en `Registro.tsx`, envío automático al recuperar red y accesos desde `ModoCancha` y `VistaOffline`.

### Archivos

- `web/src/offline/copiaLocal.ts`, `web/src/offline/sincronizar.ts`, `web/src/offline/contexto.ts`, `web/src/offline/VistaOffline.tsx` (y sus tests).
- `web/src/sesion/ProveedorSesion.tsx`, `web/src/sesion/RequiereSesion.tsx` (y sus tests).
- `web/src/paginas/Registro.tsx`, `web/src/paginas/ModoCancha.tsx` (y sus tests).
- `docs/PROJECT_MAP.md` y `docs/CURRENT_STATE.md` (al cerrar).

### Terminado cuando

- La copia local incluye registros de planificados de los próximos 14 días, realizados de hoy y entrenamientos con cambios pendientes de días anteriores.
- Los cambios del registro se guardan en el dispositivo en un espacio aparte de la copia local (las descargas no los pisan) y se envían automáticamente al volver la red.
- Se puede abrir `/entrenamientos/:id/registro` en `modo-offline`, desde `ModoCancha` y desde `VistaOffline`, editar asistencia, bloques y notas, y recuperar los cambios al reabrir.
- Los tests nuevos y existentes pasan con `./mvnw clean verify` y `npm run lint` sin errores.

### Fuera de alcance

- Aviso visible "Cambios sin enviar", confirmación de cierre de sesión con pendientes y diálogo de elección completa ante choque 409 entre dispositivos (T37).
- Tiempos del cronómetro en el registro (T38).
- Últimos realizados en el inicio (T39).
- Cambios en el backend.

### Verificación pendiente

- Chequeo menor en tablet física cuando el usuario la tenga a mano: sensación táctil del dibujo libre con dedo/lápiz, pantalla completa (Android) y Wake Lock prolongado (T31 se validó en celular por Tailscale HTTPS y en navegador con el servidor apagado).

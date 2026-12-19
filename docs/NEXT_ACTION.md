# Próxima acción

La próxima sesión empieza acá.

## T29. Descarga de los próximos entrenamientos, aviso sin internet y cierre de sesión sin red

Sexta tarea del paso 4. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 4: tareas"). Implementa la copia local en IndexedDB de los próximos entrenamientos planificados (hoy hasta +14 días, de todos los equipos), el aviso "Listo para usar sin internet", la actualización automática (al abrir la app, al volver a ella y al recuperar la red) y el cierre de sesión sin red con revocación pendiente en el servidor (problema conocido del paso 4). La entrada sin red y el modo cancha desde la copia local llegan en T30.

### Qué hacer

- Leer las decisiones 2, 49, 50 y 51, y en `diseno.md` la sección 7 (funcionamiento sin conexión).
- Instalar las librerías aprobadas `idb` (en `dependencies`) y `fake-indexeddb` (en `devDependencies`, solo para tests) en `web/` (`CURRENT_STATE.md`, "Librerías aprobadas").
- Crear la capa de copia local en IndexedDB (p. ej. `web/src/offline/copiaLocal.ts` y sus tests con `fake-indexeddb`):
  - Guardar por usuario (`usuarioId`) los entrenamientos planificados desde hoy hasta +14 días de todos los equipos con su detalle completo (bloques, dibujos, asignaciones y nombres necesarios para modo cancha).
  - Depurar los entrenamientos que salgan de la ventana o se cancelen.
  - Borrar la copia al cerrar sesión (también sin red) o al entrar otro usuario, y ocultarla si la sesión vence sola hasta volver a entrar (decisión 51).
- Implementar la descarga y actualización automática (al abrir con sesión, al volver a la app con `visibilitychange`/`focus` y al recuperar la red con `online`, sin corridas solapadas) y mostrar el aviso **"Listo para usar sin internet"** cuando la copia está sincronizada.
- Resolver el cierre de sesión sin red (problema conocido del paso 4, decisión 51): si `POST /api/auth/logout` falla por red o tiempo límite, borrar la copia local y registrar un logout pendiente para completarlo en el servidor al volver la conexión o recargar con red, antes de intentar `renovar()`.
- Tests con `fake-indexeddb`: copia local, depuración fuera de ventana o cancelados, cambio de usuario, copia oculta al vencer sesión, actualización automática, aviso "Listo para usar sin internet" y cierre de sesión sin red con revocación al reconectar.

### Archivos

- `web/package.json`, `web/package-lock.json`.
- `web/src/offline/` (módulos y tests).
- `web/src/sesion/ProveedorSesion.tsx`, `web/src/sesion/ProveedorSesion.test.tsx`.
- `web/src/Marco.tsx` (y `web/src/Inicio.tsx` si corresponde).
- `web/src/api/cliente.ts` (solo si hace falta).
- `docs/PROJECT_MAP.md`, `docs/CURRENT_STATE.md` y `docs/HISTORIAL.md` (al cerrar).

### Terminado cuando

- Con sesión activa y red, se descargan en IndexedDB los entrenamientos planificados desde hoy hasta +14 días de todos los equipos (con todo lo necesario para modo cancha) y se muestra el aviso "Listo para usar sin internet".
- La copia se actualiza al abrir la app, al volver a ella y al recuperar la red, eliminando entrenamientos fuera de ventana o cancelados.
- Cerrar sesión borra la copia local incluso sin red, y al volver la red o recargar se completa el logout en el servidor sin reabrir la sesión vieja.
- Si la sesión vence sola, la copia queda oculta hasta volver a entrar; si entra otra persona, la copia del usuario anterior se borra.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Entrar sin red sin contraseña, ver la lista descargada sin conexión y abrir el modo cancha desde la copia local (T30).
- Prueba a mano en la tablet en modo avión (T31).
- Registro de asistencia, notas y tiempos sin red (paso 5) y librerías no aprobadas.

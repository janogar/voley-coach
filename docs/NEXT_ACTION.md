# Próxima acción

La próxima sesión empieza acá.

## T37. Avisos: cambios sin enviar, cierre de sesión con pendientes y choque entre dispositivos

Sexta tarea del paso 5. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 5: tareas"). Completa las decisiones 51, 59 y 60 sobre la base de T36: muestra el aviso visible "Cambios sin enviar", avisa y pide confirmación al cerrar sesión si hay cambios locales sin enviar, y ofrece la resolución completa ante choque `409` entre dispositivos (elegir qué versión entera queda: la de este dispositivo o la ya guardada, sin combinar).

### Qué hacer

- Leer las decisiones 2, 51, 59 y 60.
- En `web/src/Marco.tsx` y `web/src/offline/VistaOffline.tsx` (usando `useEstadoOffline()` / `ContextoOffline`):
  - mostrar el aviso visible **"Cambios sin enviar"** cuando haya registros pendientes de envío (`pendientes > 0`), tanto con conexión (mientras haya pendientes o conflictos) como en `modo-offline`;
  - al tocar "Cerrar sesión" (desde `Marco` o `VistaOffline`) con cambios sin enviar (`pendientes > 0`), avisar que los cambios sin enviar se van a perder y pedir confirmación antes de ejecutar `salir()` (decisión 59).
- En `web/src/offline/copiaLocal.ts`, `web/src/offline/sincronizar.ts` y `web/src/paginas/Registro.tsx`:
  - cuando haya un choque `409` (ya sea al guardar en `Registro.tsx` o marcado en segundo plano al reconectar), avisar al usuario y permitir elegir cuál versión queda entera: **la de este dispositivo** (reintentar guardando el borrador local con la versión actual del servidor) o **la ya guardada** (cargar la versión del servidor y descartar el pendiente local), sin combinar (decisión 60);
  - permitir abrir y resolver fácilmente los registros en conflicto (por ejemplo, marcando o enlazando los pendientes/conflictos donde corresponda si hace falta).
- Tests de Vitest cubriendo: aviso visible "Cambios sin enviar", confirmación al cerrar sesión con pendientes (cancelar conserva sesión y pendientes; confirmar cierra y borra), y elección completa ante `409` (quedar con la versión de este dispositivo o con la ya guardada, sin combinar).

### Archivos

- `web/src/Marco.tsx`, `web/src/offline/VistaOffline.tsx`, `web/src/offline/copiaLocal.ts`, `web/src/offline/sincronizar.ts`, `web/src/offline/contexto.ts`, `web/src/sesion/ProveedorSesion.tsx`, `web/src/paginas/Registro.tsx` (y sus tests).
- `docs/PROJECT_MAP.md` y `docs/CURRENT_STATE.md` (al cerrar).

### Terminado cuando

- Se muestra el aviso visible "Cambios sin enviar" cuando existen registros pendientes, tanto online como en `modo-offline`.
- Cerrar sesión con cambios sin enviar avisa que se van a perder y pide confirmación; cancelar no cierra ni borra y confirmar completa el cierre y borra los pendientes.
- Ante un choque `409` entre dispositivos, el usuario puede elegir conservar entera la versión de este dispositivo o la ya guardada en el servidor, sin combinar, quedando el pendiente resuelto y limpio.
- Los tests nuevos y existentes pasan con `./mvnw clean verify` y `npm run lint` sin errores.

### Fuera de alcance

- Tiempos del cronómetro en el registro (T38).
- Últimos realizados en el inicio (T39).
- Cambios en el backend.

### Verificación pendiente

- Chequeo menor en tablet física cuando el usuario la tenga a mano: sensación táctil del dibujo libre con dedo/lápiz, pantalla completa (Android) y Wake Lock prolongado (T31 se validó en celular por Tailscale HTTPS y en navegador con el servidor apagado).

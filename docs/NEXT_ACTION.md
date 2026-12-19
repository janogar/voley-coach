# Próxima acción

La próxima sesión empieza acá.

## T30. Uso sin conexión: entrar sin red, ver los entrenamientos descargados y abrir el modo cancha desde la copia

Séptima tarea del paso 4. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 4: tareas"). Implementa la entrada sin red sin contraseña cuando ya existe una copia local visible en el dispositivo, la lista de entrenamientos descargados disponible sin conexión y la apertura del modo cancha desde IndexedDB. La prueba a mano en la tablet en modo avión llega en T31.

### Qué hacer

- Leer las decisiones 2, 49, 50 y 51, y en `diseno.md` la sección 7 (funcionamiento sin conexión).
- Permitir entrar sin red sin contraseña en `ProveedorSesion.tsx` (decisión 50): si al cargar la app `renovar()` falla por red o tiempo límite (`status === 0`) y hay una copia local visible (`leerEstadoCopiaLocal()` devuelve metadata, sin logout pendiente), entrar en modo sin conexión en lugar de quedar bloqueado en "Reintentar". Si no hay copia local visible (nunca entró, cerró sesión o la sesión venció sola), no entrar sin red ni mostrar datos descargados.
- En modo sin conexión, mostrar una vista clara de los entrenamientos descargados (`leerEntrenamientosLocales()`) con un aviso de que se está sin internet, enlace para abrir cada entrenamiento en modo cancha, botón para reintentar conexión (y recuperación automática al volver `online` con `renovar()`) y opción de cerrar sesión (borra la copia local y registra logout pendiente, decisión 51). No permitir crear ni editar ejercicios, equipos ni planes en modo sin conexión.
- Hacer que `ModoCancha.tsx` funcione sin conexión leyendo el entrenamiento completo desde `leerEntrenamientoLocal(id)` cuando la app está en modo sin conexión (o si la red falla y existe copia local visible), manteniendo animación con nombres, cronómetro, pantalla completa, pantalla siempre encendida y dibujo a mano alzada.
- Tests con `fake-indexeddb`: entrada sin red con copia visible, bloqueo sin copia o con copia oculta/borrada, lista de entrenamientos descargados sin red, restricciones en modo sin conexión, cierre de sesión sin red desde modo sin conexión, `ModoCancha` desde la copia local sin pedidos a la red, y vuelta al modo normal al recuperar la conexión.

### Archivos

- `web/src/sesion/contexto.ts`, `web/src/sesion/ProveedorSesion.tsx`, `web/src/sesion/ProveedorSesion.test.tsx`, `web/src/sesion/RequiereSesion.tsx`.
- `web/src/offline/` (si hace falta ampliar helpers o vistas sin conexión y sus tests).
- `web/src/Marco.tsx`, `web/src/main.tsx` (si corresponde).
- `web/src/paginas/ModoCancha.tsx`, `web/src/paginas/ModoCancha.test.tsx`.
- `docs/PROJECT_MAP.md` y `docs/CURRENT_STATE.md` (al cerrar).

### Terminado cuando

- Sin red, si ya se entró antes en el dispositivo y la copia local no fue borrada ni ocultada por vencimiento, se entra sin contraseña y se ven los entrenamientos descargados.
- Desde esa lista se puede abrir cualquier entrenamiento descargado en modo cancha y usar animación con nombres, cronómetro y dibujo a mano sin hacer pedidos a la red.
- En modo sin conexión no se permite crear ni editar ejercicios, equipos ni planes; cerrar sesión borra la copia local y registra el logout pendiente.
- Si no hay copia local visible (primera vez, cerró sesión o la sesión venció sola), no se muestran datos descargados sin red.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Prueba a mano en la tablet en modo avión (T31).
- Registro de asistencia, notas y tiempos sin red y envío de cambios pendientes (paso 5).
- Crear o editar ejercicios, equipos o planes sin conexión.

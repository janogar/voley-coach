# Historial

Lo terminado que ya no hace falta para trabajar: listas de tareas de pasos cerrados y problemas resueltos. No hace falta leerlo para una tarea; sirve para consultar por qué algo es como es.

## Tareas de pasos terminados

### Paso 1. Base del proyecto, usuarios y login

- [x] **T1.** Esqueleto del proyecto: backend, base de datos y web que compilan y pasan tests. Hecho: 2026-12-17.
- [x] **T2.** Usuarios y login en la API, adaptados de la app Entrenamiento. Hecho: 2026-12-17.
- [x] **T3.** Contraseñas, bloqueos, auditoría y alta de coaches por el administrador. Hecho: 2026-12-17.
- [x] **T4.** Login, sesión y cambio de contraseña en la web. Hecho: 2026-12-17.
- [x] **T5.** Cierre del paso 1: revisión y prueba a mano. Hecho: 2026-12-17.

### Paso 2. Editor de ejercicios animado y biblioteca

Aprobadas el 2026-12-17, con las decisiones 28 a 36.

- [x] **T6.** Definir las tareas del paso 2. Hecho: 2026-12-17.
- [x] **T7.** Ejercicios en la API: tabla, endpoints para crear, listar, ver, modificar, duplicar y borrar, y cada ejercicio solo para su dueño. Hecho: 2026-12-17.
- [x] **T8.** Biblioteca en la web: menú de la app, lista con búsqueda y filtros por objetivo, nivel, cantidad de jugadoras y material; crear, editar los datos, duplicar y borrar. Hecho: 2026-12-17.
- [x] **T9.** Editor base: Konva, cancha entera con zona libre, paleta de jugadoras y pelotas, arrastrar y borrar, un solo paso y guardado automático. Hecho: 2026-12-17.
- [x] **T10.** Materiales: carritos, conos, aros en el piso, aros de básquet y varillas en la red (se enganchan y se reparten a distancias iguales). Hecho: 2026-12-17.
- [x] **T11.** Marcas: tapes (líneas y zonas), flechas, zonas de color y texto, con controles de tamaño. Hecho: 2026-12-18.
- [x] **T12.** Pasos y animación: agregar (copia el anterior), ordenar y borrar pasos, duración, recorridos rectos o curvos por tipo, reproducir, pausar, paso a paso, repetir y velocidad. Hecho: 2026-12-18.
- [x] **T13.** Herramientas de edición: deshacer y rehacer, duplicar, rotar, alinear a la grilla y atajos de teclado. Hecho: 2026-12-18.
- [x] **T14.** Cierre del paso 2: revisión y prueba a mano. Hecho: 2026-12-18.

**Quedó para después:** miniaturas en la biblioteca, plantillas de rotaciones, exportar a PDF, compartir ejercicios entre coaches, nombres reales en los bloques (paso 3), dibujo a mano alzada y uso sin conexión (paso 4).

### Paso 3. Equipos, jugadoras, entrenamientos y calendario

Aprobadas el 2026-12-18, con las decisiones 37 a 44.

- [x] **T15.** Definir las tareas del paso 3. Hecho: 2026-12-18.
- [x] **T16.** Equipos y jugadoras en la API: tablas, endpoints para crear, listar, ver, modificar, archivar o dar de baja y borrar, y cada equipo solo para su dueño. Hecho: 2026-12-18.
- [x] **T17.** Equipos en la web: ítem en el menú, lista de equipos y plantel. Hecho: 2026-12-18.
- [x] **T18.** Entrenamientos en la API: datos, bloques ordenados con copia del ejercicio, control de versión, duplicar, cancelar y borrar. Desde acá, un equipo con entrenamientos no se puede borrar (decisión 37). Hecho: 2026-12-18.
- [x] **T19.** Calendario en la web: semana y mes, filtro por equipo; crear, duplicar, cancelar y borrar entrenamientos. Hecho: 2026-12-19.
- [x] **T20.** Armado del entrenamiento: agregar bloques desde la biblioteca o libres, ordenarlos, duración, tiempo total, materiales y guardado automático. Hecho: 2026-12-19.
- [x] **T21.** Nombres reales en los bloques (API y web) y ver la animación del bloque con esos nombres. Desde acá, una jugadora asignada en un bloque no se puede borrar (decisión 37). Hecho: 2026-12-19.
- [x] **T22.** Inicio: próximo entrenamiento y accesos rápidos. Hecho: 2026-12-19.
- [x] **T23.** Cierre del paso 3: revisión y prueba a mano. Hecho: 2026-12-19.

**Quedó para después:** modo cancha (paso 4); estado "realizado", tiempos reales, asistencia, notas y "últimos realizados" en el inicio (paso 5); entrenamientos que se repiten solos y plantillas (sin paso asignado).

### Paso 4. Modo cancha y uso sin conexión

Aprobadas el 2026-12-19, con las decisiones 45 a 52.

- [x] **T24.** Definir las tareas del paso 4. Hecho: decisiones 45 a 52 y lista de tareas del paso 4 (T24 a T31) aprobadas el 2026-12-19.
- [x] **T25.** Modo cancha: pantalla propia sin menú, con acceso desde el inicio y el armado; bloques con anterior y siguiente, animación con nombres (reproducir, pausar, paso a paso, repetir y velocidad) y cancha ajustada al ancho y al alto. Incluye la guía para abrir la app en la tablet. Hecho: `ModoCancha.tsx` en `/entrenamientos/:id/cancha` fuera de `Marco`, hook `useReproduccion.ts` compartido con `AnimacionBloque.tsx`, accesos "Abrir en la cancha" en `Entrenamiento.tsx` y `ProximoEntrenamiento.tsx`, y guía para la tablet en `PROJECT_MAP.md`.
- [x] **T26.** Cronómetro por bloque, pantalla completa y pantalla siempre encendida. Hecho: `useCronometroBloques.ts` (cuenta regresiva con tiempo de más sin sonido, cuenta hacia arriba sin duración, arranque manual, pausa, reinicio y tiempo conservado por bloque), barra del cronómetro en `ModoCancha.tsx`, botón de pantalla completa (Fullscreen API + `fullscreenchange`) y Screen Wake Lock con liberación al salir y readquisición al volver visible, ambos con degradación silenciosa.
- [x] **T27.** Dibujo a mano alzada sobre la cancha, con el dedo o un lápiz: tres colores, deshacer y borrar todo. Hecho: `trazosLibres.ts` y `CapaDibujoLibre.tsx` (capa SVG `28 × 15` con Pointer Events y `touch-action: none`, tres colores —rojo, azul y amarillo—, deshacer y borrar todo) integrados en `ModoCancha.tsx` solo en bloques con ejercicio, conviviendo con animación, cronómetro y pantalla completa, con borrado automático al cambiar de bloque o salir y sin guardar en el servidor.
- [x] **T28.** App instalable: ícono, instalación en la tablet y apertura sin red; tiempo límite en los pedidos de la web. Hecho: `vite-plugin-pwa`, íconos opacos en `web/public/`, manifiesto en español y SW con precache del app shell sin cachear `/api/*` ni `/actuator/*`, MIME `application/manifest+json` para `.webmanifest` en `SpaConfig.java`, y timeout de 15 s con `AbortController` y limpieza de timers en `web/src/api/cliente.ts` + `errorDeTiempoAgotado()`.
- [x] **T29.** Descarga de los próximos entrenamientos, aviso "Listo para usar sin internet" y cierre de sesión sin red. Hecho: instaladas `idb` y `fake-indexeddb`, capa offline en `web/src/offline/` (`copiaLocal.ts`, `logoutPendiente.ts`, `sincronizar.ts`, `contexto.ts`), integración en `ProveedorSesion.tsx` (descarga automática al abrir, volver a la app y recuperar la red; ocultado al vencer sesión; borrado al salir o cambiar de usuario; y logout pendiente antes de `renovar()` y al reconectar) y aviso "Listo para usar sin internet" en `Marco.tsx`.
- [x] **T30.** Uso sin conexión: entrar sin red, ver los entrenamientos descargados y abrir el modo cancha desde la copia. Hecho: estado `modo-offline` y `reintentarConexion` en `web/src/sesion/contexto.ts` y `ProveedorSesion.tsx` (entrada sin red con copia visible, reintento manual y recuperación automática con `online`), vista `web/src/offline/VistaOffline.tsx`, guardia en `RequiereSesion.tsx` que restringe el modo sin conexión a `/` y `/entrenamientos/:id/cancha`, y carga desde `leerEntrenamientoLocal` en `ModoCancha.tsx` (en modo sin conexión o ante fallo de red con copia visible).
- [x] **T31.** Cierre del paso 4: revisión y prueba a mano en la tablet, también en modo avión. Hecho: revisión conjunta de T25–T30 contra decisiones 45–52 sin fallos en código, prueba en celular por Tailscale HTTPS y prueba de modo avión real apagando/prendiendo el servidor local (Service Worker, vista offline, modo cancha completo, cronómetro, dibujo libre, cierre de sesión sin red y revocación en PostgreSQL al reconectar), 2026-12-19.

**Librerías aprobadas:** `vite-plugin-pwa` (T28), `idb` (T29) y `fake-indexeddb`, solo para los tests (T29).

**Quedó para después:** asistencia, notas, tiempos reales, envío de cambios pendientes y aviso si dos dispositivos cambiaron lo mismo (paso 5); publicación en el servidor (paso 6); crear o editar sin conexión y guardar los dibujos a mano (sin paso asignado).

## Problemas resueltos

- El cambio de contraseña aceptaba la misma que ya estaba, también la temporal. Resuelto en T4 (decisión 26), 2026-12-17.
- Una sesión podía sobrevivir a un reseteo o cambio de contraseña si un dispositivo renovaba, o entraba con la contraseña vieja, en ese mismo momento. Renovar y entrar ahora toman primero el bloqueo de la fila del usuario, y el login vuelve a comprobar la contraseña antes de abrir la sesión. Resuelto en T5, 2026-12-17.
- Los datos inválidos daban "Invalid request content." y la web lo mostraba. Resuelto en T5, 2026-12-17.
- El botón de mostrar la contraseña tenía el nombre en inglés para los lectores de pantalla. Resuelto en T5, 2026-12-17.
- `.claude/launch.json` no definía `JWT_SECRET` y la app no arrancaba desde el panel. Resuelto en T5 con un valor solo para desarrollo, 2026-12-17.
- El comentario de `JwtAUsuarioPrincipal` no mencionaba la excepción del cambio de contraseña. Resuelto en T5, 2026-12-17.
- El editor perdía el último cambio si se salía de la pantalla antes del guardado automático, o lo cambiado durante un guardado en curso. Ahora lo pendiente se guarda al salir. Resuelto después de T19, 2026-12-19.
- Al salir del armado con cambios sin guardar, el calendario podía mostrar el dato anterior hasta recargar, y el inicio también. Ahora los dos esperan a que termine el guardado antes de pedir la lista. Resuelto en T23, 2026-12-19.
- Si un puesto se repetía en el dibujo, el selector decía "Punta 1" y "Punta 2", pero los dos círculos mostraban solo "P". La animación del bloque ahora muestra "P1" y "P2". Resuelto en T23, 2026-12-19.
- En tablet, la vista de mes del calendario escondía sábado y domingo en vertical, y en horizontal partía los nombres de equipo. Resuelto en T23, 2026-12-19.
- Los pedidos de la web no tenían tiempo límite y con mala señal podían quedar cargando indefinidamente. Ahora cortan a los 15 segundos con `AbortController` y muestran un error en español. Resuelto en T28, 2026-12-19.
- Si "Cerrar sesión" fallaba por falta de red o tiempo límite, la cookie seguía viva y al recargar con red la sesión volvía. Ahora se borra la copia local, se registra un logout pendiente en `localStorage` (sin tokens) y se completa `POST /api/auth/logout` al volver la red o recargar antes de intentar `renovar()`. Resuelto en T29 (decisión 51), 2026-12-19.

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

### Paso 5. Registro: qué se hizo, asistencia y notas

Aprobadas el 2026-12-19, con las decisiones 53 a 60.

- [x] **T32.** Definir las tareas del paso 5. Hecho: decisiones 53 a 60 y lista de tareas del paso 5 (T32 a T40) aprobadas el 2026-12-19.
- [x] **T33.** Registro en la API: estado "realizado", bloques, asistencia, notas, número de versión propio y bloqueo del plan. Hecho: migración `V7__registro.sql`, `GET`/`PUT /api/entrenamientos/{id}/registro` con versión propia y 409, bloqueo del plan en `REALIZADO`, 409 al borrar jugadoras con asistencia o notas, y 13 tests nuevos de API.
- [x] **T34.** Pantalla de registro con conexión: bloques, nota general, marcar como realizado y volver a planificado. Se abre desde el armado y el calendario, que muestran el estado "realizado"; el armado queda de solo lectura. Hecho: tipos de registro y `REALIZADO` en `web/src/entrenamientos/tipos.ts`, ruta `/entrenamientos/:id/registro` y pantalla `Registro.tsx` con guardado automático secuencial, 409 con recarga y solo lectura en `CANCELADO`, estado `Realizado` y acceso al registro en `Calendario.tsx` y `Entrenamiento.tsx` (con plan de solo lectura), y 19 tests nuevos de Vitest.
- [x] **T35.** Asistencia y notas por jugadora en la pantalla de registro. Hecho: sección de asistencia y notas individuales en `web/src/paginas/Registro.tsx` (jugadoras activas y dadas de baja con datos, `Presente`/`Ausente`/`Tarde` desmarcables, "Todas presentes", nota desplegable hasta 2000 caracteres recortada, guardado automático secuencial, recarga en 409 y solo lectura en `CANCELADO`), y tests nuevos en `web/src/paginas/Registro.test.tsx`.
- [x] **T36.** Registro sin conexión: descarga, cambios guardados en el dispositivo aparte de la copia local y envío al volver la red. Se abre también desde el modo cancha y la lista sin conexión. Hecho: IndexedDB v2 en `web/src/offline/copiaLocal.ts` con almacenes separados `registros` y `registrosPendientes` (planificados `hoy..+14`, realizados de hoy y pendientes de días anteriores, ocultado/borrado por sesión), envío ordenado y descarga conjunta en `sincronizar.ts`, ruta `/entrenamientos/:id/registro` habilitada en `modo-offline` (`RequiereSesion.tsx` y `ProveedorSesion.tsx`), guardado local-first y carga offline en `Registro.tsx`, accesos `Abrir registro` en `ModoCancha.tsx` y `VistaOffline.tsx`, y tests nuevos de Vitest.
- [x] **T37.** Avisos: cambios sin enviar, cierre de sesión con pendientes y choque entre dispositivos. Hecho: badge "Cambios sin enviar" y confirmación de cierre de sesión con pendientes en `Marco.tsx` y `VistaOffline.tsx`, `registrosEnConflicto` en `contexto.ts` y `ProveedorSesion.tsx` con aviso y enlace directo desde `Marco.tsx`, respaldo de `registroBase` en `copiaLocal.ts`, resolución completa ante `409` en `Registro.tsx` (elegir entera la versión de este dispositivo o la ya guardada, sin combinar) y tests nuevos de Vitest.
- [x] **T38.** Tiempos del cronómetro en el registro. Hecho: almacén `tiemposCronometro` en IndexedDB v3 (`web/src/offline/copiaLocal.ts`) por usuario y entrenamiento con ciclo de vida de sesión y marca `aplicados`, conversión `milisegundosAMinutosReales` y guardado al pausar/cambiar/reiniciar/salir en `useCronometroBloques.ts` y `ModoCancha.tsx`, prellenado automático de bloques vacíos sin pisar valores guardados ni editados a mano (online y `modo-offline`) en `Registro.tsx`, y tests nuevos de Vitest.
- [x] **T39.** Últimos realizados en el inicio. Hecho: componente `web/src/entrenamientos/UltimosRealizados.tsx` (últimos 5 en estado `REALIZADO` de los últimos 365 días, orden descendente con enlace directo a `/entrenamientos/:id/registro`, estado vacío, reintento y `trasGuardar`), integrado en `web/src/Inicio.tsx`, y tests nuevos en `UltimosRealizados.test.tsx` e `Inicio.test.tsx`.
- [x] **T40.** Cierre del paso 5: revisión y prueba a mano, también sin internet. Hecho: suite completa (`./mvnw clean verify`: 163 tests backend y 463 de Vitest) y `npm run lint` en verde sin cambios de código; prueba a mano en tablet física por Tailscale HTTPS (online y sin conexión: registro de bloques, cronómetro, nota general, marcar como realizado/volver a planificado y bloqueo del plan, asistencia, notas individuales, 409 al borrar jugadora con datos, guardado local-first con "Cambios sin enviar" y envío al reconectar, confirmación de logout con pendientes, conflicto 409 entre dispositivos, "Últimos realizados", más validación física de dibujo libre, pantalla completa y Wake Lock), 2026-12-19.

No hicieron falta librerías nuevas.

**Quedó para después:** historial y porcentaje de asistencia por jugadora, aviso de entrenamientos pasados sin registrar y minutos de llegada tarde (sin paso asignado); publicación en el servidor y copias de seguridad (paso 6).

### Paso 6. Publicación en el servidor

Aprobadas el 2026-12-19, con las decisiones 61 a 66.

- [x] **T41.** Definir las tareas del paso 6. Hecho: decisiones 61 a 66 y lista de tareas del paso 6 (T41 a T48) aprobadas el 2026-12-19.
- [x] **T42.** Límite de intentos en el cambio de contraseña (decisión 61). Hecho: `PasswordService.cambiar` suma al mismo contador que el login vía `BloqueoService` con `noRollbackFor = DatosInvalidosException.class`, bloquea por 15 minutos con 403 al llegar a 5 errores seguidos sin cerrar sesiones abiertas y reinicia el contador al cambiar bien; 6 tests nuevos de integración, commit real y concurrencia.
- [x] **T43.** Borrado diario de los refresh tokens vencidos o revocados (decisión 62). Hecho: `@EnableScheduling` en `VoleyCoachApplication`, consulta única `borrarVencidosORevocados` en `RefreshTokenRepository` y método `limpiarVencidosORevocados()` programado a las 04:00 `America/Argentina/Buenos_Aires` en `RefreshTokenService`, conservando los vigentes y los reemplazados todavía vigentes sin revocar (decisión 19); 3 tests nuevos en `RefreshTokenServiceTest`.
- [x] **T44.** Imagen y compose del servidor (decisión 63). Hecho: `Dockerfile` multi-etapa (build JDK 21 noble con `libatomic1` y runtime JRE 21 alpine sin root y con `HEALTHCHECK` a `/actuator/health`), `.dockerignore`, `docker-compose.prod.yml` (`voley-coach-prod`, `postgres:18` sin puerto publicado, `app` solo en `127.0.0.1:${PUERTO:-8082}:8082` exigiendo `DB_PASSWORD` y `JWT_SECRET`) y `.env.example`, probados y limpiados en la Mac.
- [x] **T45.** Script de actualización, probado en la Mac, y guía de despliegue (decisión 63). Hecho: `scripts/actualizar.sh` (ejecutable, valida `.env` y `docker-compose.prod.yml`, `git pull --ff-only` opcional con `--sin-pull`, `up -d --build` y espera `/actuator/health` = `UP` mostrando estado y logs si falla; probado y limpiado en la Mac) y `docs/DESPLIEGUE.md` (instalación, `.env`, actualización manual, logs/salud, Tailscale Funnel en T47 y sin copias de seguridad según decisión 65).
- [x] **T46.** Preparar el servidor: medir memoria y disco libres, ver qué puertos están ocupados y hacer la primera instalación, todavía sin acceso desde internet. Hecho: RAM disponible <medida> antes / <medida> después (<medida> totales), disco `/` <medida> libres (<medida>) antes / <medida> (<medida>) después (<medida> totales), `8082`/`<puerto-publico>`/`<puerto-de-reserva>` libres y `<puerto-publico-otra-app>` ocupado por Funnel de `app-entrenamiento` (`127.0.0.1:<puerto-otra-app>`); Deploy Key dedicada de solo lectura `<alias-ssh>` (`<clave-ssh>`, sin tocar `<otro-repositorio>`), repo clonado en `<carpeta-de-la-app>`, `.env` (`600`), base vacía (12 tablas con 0 filas y 7 migraciones Flyway) y `voley-coach-prod` saludable escuchando solo en `127.0.0.1:8082` (`UP`), con PostgreSQL sin puertos al host.
- [x] **T47.** Publicar con Tailscale Funnel (decisiones 20 y 64) y comprobar el acceso por HTTPS. Hecho: publicado `http://127.0.0.1:8082` de forma persistente en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` con `tailscale funnel --bg --https=<puerto-publico>`, comprobado desde fuera por HTTPS (`/actuator/health` `UP`, SPA `/`, `/manifest.webmanifest` y `/registerSW.js` en `200`), confirmado el Funnel de `app-entrenamiento` en `<puerto-publico-otra-app>` intacto y PostgreSQL sin puertos al host, y actualizada la sección 7 de `docs/DESPLIEGUE.md`.
- [x] **T48.** Cierre del paso 6: prueba en la tablet con la dirección real (instalar, entrar, modo cancha y registro sin conexión) y reinicio del servidor. Hecho: creado el primer `ADMIN` (`<correo-personal>`) y limpiado `.env`, comprobados contenedores saludables con `unless-stopped`, `docker`/`tailscaled` `enabled` y Funnels `<puerto-publico-otra-app>` y `<puerto-publico>`; probados en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` el ejercicio animado (`Prueba T48`), entrenamiento con bloque libre y asignaciones, y modo cancha (nombres, animación, cronómetro y cambio de bloque), verificados en PostgreSQL y limpiados luego los datos de prueba. Por decisión del usuario se saltearon el registro sin conexión en tablet/navegador y el reinicio en vivo del servidor; `./mvnw clean test` en verde (172 tests), 2026-12-20.

No hicieron falta librerías nuevas.

**Quedó para después:** despliegue automático, pantallas de usuarios y auditoría, dominio propio (decisión 20), copias de seguridad (decisión 65), los problemas "Sin paso asignado" y el rediseño visual (paso 7).

### Paso 7. Aspecto nuevo, con los ejercicios en miniatura

Aprobadas el 2026-12-20, con las decisiones 67 a 71.

- [x] **T49.** Base visual: colores, tipografía e íconos en el menú, los botones y las tarjetas, en claro y en oscuro (decisiones 67, 69 y 70). La tipografía y los íconos van incluidos en la app, para que se vean sin conexión. Hecho: paleta verde azulado claro/oscuro automático, `Plus Jakarta Sans` local precacheada en `.woff2` e íconos `lucide-react` aplicados en menú, botones y tarjetas sin tocar `Cancha.tsx`.
- [x] **T50.** Menú abajo, con íconos, en pantallas de menos de 1200 px de ancho (decisión 71). Hecho: `Marco` usa `useMediaQuery('(min-width: 1200px)')` para mostrar barra inferior fija con íconos (`AppShell.Footer` + `Marco.css`) por debajo de 1200 px y barra lateral desde 1200 px, sin hamburguesa y reservando el espacio inferior (`data-offset-footer`).
- [x] **T51.** Miniatura en la API: cada ejercicio guarda una versión reducida de su dibujo, calculada al guardar, y la lista la devuelve. Una migración completa los que ya existen (decisión 68). Hecho: migración `V8__miniatura_ejercicio.sql` con backfill, cálculo en `ControlDibujo` y persistencia/copia en `EjercicioService`, exposición en `GET /api/ejercicios` vía `EjercicioResumenResponse` y `EjercicioRepository`, y tests unitarios, de API y de migración.
- [x] **T52.** Miniaturas en la biblioteca y en la ventana para agregar un ejercicio (decisiones 67 y 68). Hecho: `miniatura?: unknown` en `EjercicioResumen`, componente SVG reutilizable `MiniaturaCancha` (colores decisión 69, posiciones iniciales y flechas del primer movimiento), integrado en `Biblioteca` y `ElegirEjercicio`, y tests nuevos/actualizados.
- [x] **T53.** Miniatura en cada bloque con ejercicio del armado del entrenamiento (decisiones 67 y 68). Hecho: `miniatura?: unknown` en `BloqueArmado` (sin enviar en `PUT`, limpiada al fusionar/actualizar desde biblioteca), `MiniaturaCancha` en bloques `EJERCICIO` de `Entrenamiento.tsx` (cargados, recién agregados antes del guardado y en modo solo lectura; bloques `LIBRE` sin miniatura), y tests en `armado.test.ts` y `Entrenamiento.test.tsx`.
- [x] **T54.** Inicio: el próximo entrenamiento arriba, con sus ejercicios dibujados (decisiones 67 y 68). Hecho: `ProximoEntrenamiento.tsx` carga en paralelo `GET /api/entrenamientos/{id}` para los entrenamientos del próximo día y muestra las `MiniaturaCancha` (con título) de los bloques `EJERCICIO` omitiendo `LIBRE` y degradando sin error si faltan o falla el detalle; `Inicio.tsx` pasa a `Container size="lg"` y destaca el próximo entrenamiento arriba; tests actualizados/agregados en `ProximoEntrenamiento.test.tsx` e `Inicio.test.tsx`.
- [x] **T55.** Cierre del paso 7: revisión completa, prueba en la tablet y actualización del servidor. Hecho: `npm --prefix web run lint` y `./mvnw clean verify` en verde (`176` tests backend, `485` tests Vitest en `31` archivos); revisión visual en navegador (`1280×800`, `768×1024`, `1024×768`, modo oscuro del webview sobre base temporal `voley_review_t55` luego borrada, salteando la tablet física por decisión del usuario) verificando paleta, tipografía e íconos locales, menú lateral/inferior y miniaturas en inicio, biblioteca, selector y armado; `git push origin desarrollo` (`c7cc3b9..7202968`), servidor actualizado con `./scripts/actualizar.sh` aplicando `V8__miniatura_ejercicio.sql`, y comprobación HTTPS en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` (`/actuator/health` `UP`, `/` `200` con `#0f766e`, `/manifest.webmanifest`, `/sw.js` y `/registerSW.js` en `200`, y `<puerto-publico-otra-app>` intacto). El reinicio en vivo del servidor volvió a requerir contraseña interactiva en `sudo reboot` (`docker`/`tailscaled` `enabled` y `unless-stopped` reconfirmados), 2026-12-20.

**Quedó para después:** despliegue automático, pantallas de usuarios y de auditoría, los problemas "Sin paso asignado" y lo pospuesto de los pasos anteriores.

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
- `POST /api/yo/password` no limitaba los intentos con la contraseña actual incorrecta. Ahora suma al mismo contador que el login y bloquea por 15 minutos al quinto error seguido sin cerrar sesiones abiertas. Resuelto en T42 (decisión 61), 2026-12-19.
- Los refresh tokens vencidos o revocados nunca se borran de la base. Ahora una tarea diaria a las 04:00 hora de Argentina los elimina conservando los vigentes y los reemplazados todavía vigentes sin revocar. Resuelto en T43 (decisión 62), 2026-12-19.
- El aviso "Listo para usar sin internet" aparecía aunque fallara el service worker, porque solo miraba los entrenamientos descargados. Ahora pide también que el service worker esté activo (`useAppGuardada`). Resuelto el 2026-12-20.

# Mapa del proyecto

Dónde está cada cosa y cómo se conecta. Describe lo que existe; las reglas que lo gobiernan están en `DECISIONS.md`. Se actualiza en el mismo commit que mueve, crea o borra paquetes, endpoints o migraciones.

## Estructura del repo

| Ruta | Qué es |
|---|---|
| `CLAUDE.md` | Qué leer al empezar una sesión |
| `docs/` | `diseno.md` (cómo es la app), `DECISIONS.md`, `PROJECT_MAP.md`, `CURRENT_STATE.md`, `NEXT_ACTION.md`, `SESSION_LOG.md`, `ACUERDOS.md`, `HISTORIAL.md` y `REUTILIZAR_SEGURIDAD.md` (qué se trae de la app Entrenamiento) |
| `.claude/skills/` | Flujo de trabajo para Claude: `tarea`, `cierre`, `acordar` y `encadenar` |
| `.claude/agents/` | Subagentes que usa `/tarea`: `explore` (lee) e `implementer` (escribe) |
| `.claude/settings.json` | Comandos de git bloqueados (push, merge, reset y otros) |
| `.agents/skills/` | Las mismas cuatro skills en la versión para Antigravity |
| `pom.xml`, `mvnw` | Maven de un solo módulo (`./mvnw`). `frontend-maven-plugin` baja Node a `web/node` y arma la web en `prepare-package`; `maven-resources-plugin` la copia a `target/classes/static`; los tests de Vitest corren en `verify` |
| `docker-compose.yml` | PostgreSQL 18 de desarrollo, en `127.0.0.1:5434` (base, usuario y contraseña `voley`). Entrenamiento usa el 5433 |
| `.claude/launch.json` | Cómo arranca la app desde el panel de vista previa: `java -jar` del jar, puerto 8082, con un `JWT_SECRET` solo para desarrollo si la variable no está definida |
| `src/main/java/com/voleycoach/` | Código del backend, en los paquetes de abajo, más `VoleyCoachApplication` |
| `…/config/` | `SecurityConfig` (reglas de acceso, único lugar donde se controla el rol `ADMIN`; BCrypt y firma de tokens) y `SpaConfig` (sirve la web y devuelve `index.html` en las rutas de la web; registra el tipo MIME `application/manifest+json` para `.webmanifest`; lo que no existe en `/api` y `/actuator`, y los archivos que faltan, dan 404) |
| `…/security/` | Usuario autenticado, conversión del JWT, carga del usuario por email y errores 401 y 403 en JSON |
| `…/controller/` | `AuthController`, `RefreshTokenCookie` (cookie `voley_refresh`), `YoController`, `UsuarioController` y `AuditoriaController` (solo administrador), `EjercicioController`, `EquipoController` (equipos y sus jugadoras), `EntrenamientoController` (entrenamientos y sus bloques) y `ApiExceptionHandler` (errores como `ProblemDetail`, con el detalle en español para datos inválidos y JSON mal formado) |
| `…/service/` | `LoginService` (login, renovación y access token), `RefreshTokenService` (apertura de la sesión del login, rotación, margen de 60 segundos y cierre de todas las sesiones; al rotar bloquea la fila del usuario antes que la del token), `PasswordService` (cambio, reseteo y la única validación de contraseñas), `BloqueoService` (automático y manual), `AuditoriaService`, `UsuarioService` (alta y lista), `EjercicioService` (biblioteca: todo filtra por el dueño; versión con `@Version` y 409), `ControlDibujo` (control liviano del dibujo y cálculo de jugadoras y materiales), `EquipoService` (equipos y plantel: todo filtra por el dueño; sin número de versión; 409 al borrar un equipo con entrenamientos o una jugadora asignada en un bloque), `EntrenamientoService` (entrenamientos y bloques: el dueño es el del equipo; guarda todos los bloques juntos, copia el ejercicio en el bloque y controla las jugadoras asignadas a su dibujo; versión con `@Version` y 409) y `excepcion/` |
| `…/model/`, `…/repository/`, `…/dto/` | `Usuario`, `Rol`, `RefreshToken`, `EventoAuditoria`, `TipoEventoAuditoria`, `Ejercicio`, `Objetivo`, `Nivel`, `Equipo`, `Jugadora`, `Puesto`, `Entrenamiento`, `EstadoEntrenamiento`, `Bloque` y `TipoBloque`; sus repositorios (`UsuarioRepository` tiene las lecturas con bloqueo de fila que usa todo cambio a un usuario; `EjercicioRepository` arma la lista sin el dibujo; `EquipoRepository`, la de equipos con la cantidad de jugadoras activas; `EntrenamientoRepository`, la de un rango de fechas sin los bloques, que se guardan a través de su entrenamiento, igual que las asignaciones, un mapa de elemento a jugadora en `Bloque`; `JugadoraRepository` dice si una jugadora está asignada); y los cuerpos de la API (`EjercicioCopia` es la copia que guarda un bloque) |
| `…/init/PrimerAdmin` | Crea el primer administrador desde `ADMIN_EMAIL` y `ADMIN_PASSWORD` si no hay ninguno |
| `src/main/resources/application.properties` | Puerto 8082 (`PUERTO`), solo `127.0.0.1` (`DIRECCION`) y base por `DB_URL`, `DB_USER`, `DB_PASSWORD`. `JWT_SECRET` es obligatorio (al menos 32 bytes); `ADMIN_EMAIL` y `ADMIN_PASSWORD`, opcionales. Hibernate solo valida |
| `src/main/resources/db/migration/` | Migraciones Flyway. `V1__usuarios.sql`: tablas `usuario` y `refresh_token`. `V2__contrasenas_y_bloqueos.sql`: columnas de bloqueo en `usuario` y tabla `evento_auditoria`. `V3__ejercicios.sql`: tabla `ejercicio`, con el dibujo en `jsonb` y etiquetas y materiales como arrays. `V4__equipos.sql`: tablas `equipo` y `jugadora`; al borrar un equipo la base borra sus jugadoras. `V5__entrenamientos.sql`: tablas `entrenamiento` y `bloque`, con la copia del ejercicio en `jsonb`; la base no deja borrar un equipo con entrenamientos, borra los bloques con su entrenamiento y deja sin origen los de un ejercicio borrado. `V6__asignaciones.sql`: tabla `asignacion`, la jugadora real de cada elemento del dibujo de un bloque; se borra con su bloque y la base no deja borrar una jugadora asignada |
| `src/test/java/com/voleycoach/` | `VoleyCoachApplicationTest` (arranque contra PostgreSQL 18 con Testcontainers), los tests de `config/`, `controller/`, `init/` y `service/` (`BloqueoServiceTest` y `RefreshTokenServiceTest` corren sin transacción de prueba y limpian lo que crean), y en `support/`, `PostgresTestcontainersConfig` y `ApiTest` (base de los tests de la API: usuarios, tokens y cookies de prueba) |
| `src/test/resources/config/application.properties` | Secreto JWT de prueba y administrador inicial apagado |
| `web/` | React 19, Vite 8, TypeScript 6, Mantine 9, React Router 8, Konva (`konva` / `react-konva`), `vite-plugin-pwa` (PWA instalable con manifiesto en español, service worker del app shell sin cachear `/api/*` ni `/actuator/*`, e íconos en `web/public/`), `idb` (copia local en IndexedDB) y `fake-indexeddb` (tests). En desarrollo, `npm run dev` usa el puerto 5174 y reenvía `/api` y `/actuator` al 8082 |
| `web/src/main.tsx`, `web/src/Marco.tsx`, `web/src/Inicio.tsx` | El tema de Mantine y las rutas de la web (`/login`, `/`, `/calendario`, `/ejercicios`, `/equipos`, `/equipos/:id`, `/entrenamientos/:id`, `/ejercicios/:id` y `/entrenamientos/:id/cancha` fuera de `Marco`, `/cambiar-password` y "Página no encontrada"); `Marco` es el menú (barra lateral con Inicio, Calendario, Biblioteca y Equipos, que en pantallas chicas se abre con un botón, el aviso "Listo para usar sin internet" en el encabezado cuando la copia local está sincronizada, y "Mi cuenta" con cambiar contraseña y cerrar sesión), que envuelve `/`, `/calendario`, `/ejercicios`, `/equipos`, `/equipos/:id` y `/entrenamientos/:id` (que marca Calendario como activo); el inicio, que muestra el nombre del usuario, el próximo entrenamiento y accesos rápidos a Calendario, Biblioteca y Equipos |
| `web/src/api/` | `cliente.ts` (`pedir` con GET, POST, PUT y DELETE: token, tiempo límite de 15 s en `TIMEOUT_PEDIDO_MS`, una sola renovación compartida y errores; `renovar` y `cerrarSesion`), `errores.ts` (`ErrorApi`, `errorDeRed` y `errorDeTiempoAgotado`) y `sesion.ts` (access token, solo en memoria) |
| `web/src/sesion/` | `ProveedorSesion` (recupera la sesión al cargar, entrar y salir; gestiona la copia local con descarga automática al abrir, volver a la app y recuperar la red, ocultado al vencer la sesión, borrado y logout pendiente sin red), `RequiereSesion` (guardia de las rutas), `contexto.ts` (`useSesion`) y `token.ts` (lee id, rol y cambio pendiente del token) |
| `web/src/offline/` | `copiaLocal.ts` (IndexedDB con `idb`: copia por usuario de los próximos 14 días planificados, depuración, ocultado y borrado), `logoutPendiente.ts` (marca de logout pendiente en `localStorage` sin tokens y completado deduplicado), `sincronizar.ts` (descarga sin corridas solapadas e invalidación en vuelo) y `contexto.ts` (`ContextoOffline` y `useEstadoOffline`) |
| `web/src/paginas/` | `Login`, `CambiarPassword`, `NoEncontrada`, `Biblioteca` (lista de ejercicios con búsqueda, filtros, enlace para abrir cada ejercicio en el editor, duplicar y borrar con confirmación), `Editor` (editor de ejercicios con guardado automático, control de versión 409, barra de deshacer/rehacer/grilla y atajos de teclado), `Equipos` (lista de equipos con crear, editar, archivar y desarchivar, y borrar con confirmación; los archivados se ocultan salvo que se marquen), `Equipo` (plantel de un equipo: agregar, editar, dar de baja y de alta, y borrar jugadoras; las dadas de baja se ocultan salvo que se marquen), `Calendario` (entrenamientos por semana o por mes en una grilla propia, con filtro por equipo; abrir, crear, duplicar, cancelar, reactivar y borrar con confirmación), `Entrenamiento` (armado: fecha, hora, objetivo y bloques de la biblioteca o libres, con tiempo total y materiales, nombres reales en las jugadoras del dibujo, la animación de cada bloque y el acceso "Abrir en la cancha"; pide el plantel una vez, solo si algún dibujo tiene jugadoras; guardado automático con una cola de un pedido a la vez, que comparten el `PUT` y "Actualizar desde la biblioteca", y control de versión 409) y `ModoCancha` (pantalla para explicar un entrenamiento en la cancha, un bloque a la vez, con animación, controles táctiles de reproducción, cronómetro por bloque, pantalla completa, pantalla siempre encendida, dibujo a mano alzada temporal sobre la cancha y notas con botón en los ejercicios y visibles en los libres; espera al guardado pendiente antes de cargar) |
| `web/src/ejercicios/` | `tipos.ts`, `textos.ts` (objetivos, niveles y materiales en español), `filtrar.ts` (búsqueda y filtros de la biblioteca) y `FormularioEjercicio` (ventana para crear y editar los datos; con un 409 avisa y carga la versión guardada) |
| `web/src/equipos/` | `tipos.ts`, `textos.ts` (puestos en español) y las ventanas `FormularioEquipo` y `FormularioJugadora` para crear y editar; si la API falla muestran el error y piden recargar la lista |
| `web/src/entrenamientos/` | `tipos.ts`, `fechas.ts` (fechas como texto `AAAA-MM-DD` en hora local: días de la semana y del mes, textos en español), `armado.ts` (funciones puras del armado: validación, cuerpo del `PUT`, fusión de la respuesta con lo editado durante el guardado, tiempo total, materiales, jugadoras del dibujo, opciones del selector de nombres y asignaciones), `AsignarNombres` (un selector por jugadora del dibujo del bloque), `useReproduccion.ts` (hook compartido de reproducción por pasos con velocidad, repetir y paso a paso), `useCronometroBloques.ts` (hook y cálculo puro del cronómetro por bloque con estado independiente y tiempo de más), `trazosLibres.ts` (coordenadas `28 × 15`, colores y helpers de path SVG para trazos libres), `CapaDibujoLibre.tsx` (`CapaDibujoLibre` con Pointer Events y `BarraDibujoLibre` con tres colores, deshacer y borrar todo), la ventana `AnimacionBloque` (reproduce el dibujo del bloque con los nombres y los puestos repetidos numerados, sin poder editarlo), `ProximoEntrenamiento` (los planificados del primer día con alguno, desde hoy y hasta un año adelante, con acceso "Abrir en la cancha" fuera del enlace del entrenamiento y su propia carga y reintento), `guardadoPendiente.ts` (registra los guardados del armado en curso, para que el calendario, el inicio y el modo cancha pidan sus datos recién cuando terminan), la ventana `ElegirEjercicio` (biblioteca con búsqueda y filtros para agregar un bloque) y la ventana `FormularioEntrenamiento` para crear y duplicar; ofrece solo equipos sin archivar y, si no hay, avisa con un enlace a Equipos |
| `web/src/editor/` | `coordenadas.ts` (área de 15 × 28 m, orientación horizontal, conversión entre metros y pantalla y redondeo a grilla de 0,5 m), `historial.ts` (pila pura de deshacer/rehacer en memoria de hasta 50 estados), `animacion.ts` (resolución de herencia por paso, estilos de recorrido, interpolación lineal y Bézier cuadrática y cálculo de fotogramas), `modelo.ts` (estado y edición del dibujo por pasos, materiales, marcas —tapes, flechas, zonas y texto—, visibilidad, recorridos, curvas, colores, tamaños, duplicado con pasos, rotación y enganche/reparto), `Cancha.tsx` (cancha de vóley en Konva con grilla opcional, rotación, orden de capas, trayectorias por tipo, elementos ocultos, arrastrar, soltar, enganches, manejadores de extremos/esquinas/curvas y selección; de forma opcional, nombres debajo de las jugadoras y otro texto en sus círculos), `Paleta.tsx` (jugadoras, coach, materiales, marcas, controles contextuales de color, trazo, tamaño en metros, texto, rotación, duplicado, visibilidad, recorrido/curva, reparto de varillas y borrado) y `BarraPasos.tsx` (barra de pasos con alta/orden/borrado, duración y controles de reproducción animada) |
| `web/src/test/` | `setup.ts` y `apiFalsa.ts` (reemplaza `fetch` y fabrica tokens y errores de prueba). Los tests van junto a cada archivo; `Inicio.test.tsx` recorre además la app entera desde `main.tsx` |

## Endpoints

| Endpoint | Acceso | Qué hace |
|---|---|---|
| `POST /api/auth/login` | Público | Devuelve el access token (15 minutos) y deja el refresh token en la cookie `voley_refresh` |
| `POST /api/auth/refresh` | Público, con la cookie | Rota el refresh token y devuelve un par nuevo |
| `POST /api/auth/logout` | Público | Cierra la sesión de la cookie y la borra. Siempre 204 |
| `GET /api/yo` | Con token | Datos del usuario autenticado |
| `POST /api/yo/password` | Con token, también con la contraseña temporal | Cambia la contraseña, cierra todas las sesiones y devuelve un par nuevo. 400 si la nueva es igual a la actual; 403 con bloqueo manual |
| `POST /api/usuarios` | Administrador | Crea un `COACH` con contraseña temporal. Email repetido: 409 |
| `GET /api/usuarios` | Administrador | Lista todas las cuentas, sin el hash |
| `POST /api/usuarios/{id}/reset-password` | Administrador | Asigna una contraseña temporal y cierra las sesiones del usuario |
| `POST /api/usuarios/{id}/bloquear` y `/desbloquear` | Administrador | Bloqueo manual, que cierra las sesiones; desbloquear levanta también el automático |
| `GET /api/auditoria` | Administrador | Eventos de auditoría, del más nuevo al más viejo |
| `GET /api/ejercicios` | Con token | Los ejercicios del usuario, del último cambio al más viejo, sin el dibujo y con la cantidad de jugadoras y los materiales |
| `GET /api/ejercicios/{id}` | Con token | El ejercicio completo, con el dibujo y el número de versión |
| `POST /api/ejercicios` | Con token | Crea un ejercicio (201). Sin dibujo guarda uno vacío. Dibujo o datos inválidos: 400 |
| `PUT /api/ejercicios/{id}` | Con token | Modifica con el número de versión: si no coincide, 409. Sin dibujo conserva el que había. Responde con la versión nueva |
| `POST /api/ejercicios/{id}/duplicar` | Con token | Copia como "<nombre> (copia)" (201) |
| `DELETE /api/ejercicios/{id}` | Con token | Borrado definitivo (204) |
| `GET /api/equipos` | Con token | Los equipos del usuario, también los archivados, por nombre y con la cantidad de jugadoras activas |
| `GET /api/equipos/{id}` | Con token | El equipo con sus jugadoras por nombre, también las dadas de baja |
| `POST /api/equipos` | Con token | Crea un equipo sin archivar (201). Datos inválidos: 400 |
| `PUT /api/equipos/{id}` | Con token | Modifica nombre, categoría y temporada. Sin número de versión: queda el último cambio |
| `POST /api/equipos/{id}/archivar` y `/desarchivar` | Con token | Archiva el equipo o lo revierte, sin borrar datos |
| `DELETE /api/equipos/{id}` | Con token | Borrado definitivo, con sus jugadoras (204). Con entrenamientos, aunque estén cancelados: 409 |
| `POST /api/equipos/{id}/jugadoras` | Con token | Crea una jugadora activa (201). Datos inválidos: 400 |
| `PUT /api/equipos/{id}/jugadoras/{jugadoraId}` | Con token | Modifica nombre, número y puesto |
| `POST /api/equipos/{id}/jugadoras/{jugadoraId}/baja` y `/alta` | Con token | Da de baja a la jugadora o lo revierte, sin borrar datos |
| `DELETE /api/equipos/{id}/jugadoras/{jugadoraId}` | Con token | Borrado definitivo (204). Asignada en un bloque, aunque el entrenamiento esté cancelado: 409 |
| `GET /api/entrenamientos?desde=&hasta=` | Con token | Los entrenamientos del usuario entre las dos fechas, inclusive, también los cancelados, por fecha y hora (sin hora, al final del día) y sin los bloques |
| `GET /api/entrenamientos/{id}` | Con token | El entrenamiento con sus bloques en orden, la copia de cada ejercicio, sus asignaciones (elemento del dibujo, id y nombre de la jugadora) y el número de versión |
| `POST /api/entrenamientos` | Con token | Crea un entrenamiento planificado y sin bloques (201). Datos inválidos: 400 |
| `PUT /api/entrenamientos/{id}` | Con token | Reemplaza fecha, hora, objetivo y la lista completa de bloques, con el número de versión: si no coincide, 409. Un bloque con id conserva su copia, uno sin id es nuevo y el que falta se borra. Cada bloque trae sus asignaciones: sin la lista conserva las que tenía y vacía las quita. Elemento que no es jugadora, alguien repetido en el bloque, dada de baja que no estaba ahí o bloque libre con asignaciones: 400. El equipo no cambia |
| `POST /api/entrenamientos/{id}/bloques/{bloqueId}/actualizar` | Con token | Reemplaza la copia por el ejercicio actual y conserva duración, notas y las asignaciones de los elementos que siguen siendo jugadoras. Versión vieja: 409; bloque libre o ejercicio borrado: 400 |
| `POST /api/entrenamientos/{id}/duplicar` | Con token | Copia los bloques, la hora y el objetivo en otro planificado, con la fecha y el equipo pedidos (201). Las asignaciones se copian solo si el equipo es el mismo |
| `POST /api/entrenamientos/{id}/cancelar` y `/reactivar` | Con token | Cambia el estado sin borrar datos, y sube la versión |
| `DELETE /api/entrenamientos/{id}` | Con token | Borrado definitivo, con sus bloques (204) |
| `GET /actuator/health` | Público | Estado de la app |

Un ejercicio, un equipo o un entrenamiento de otro usuario da 404, igual que uno que no existe; también una jugadora que no es de ese equipo y un bloque que no es de ese entrenamiento. Los GET fuera de `/api` y `/actuator` son la web y son públicos. Todo lo demás pide token, y da 403 si la contraseña temporal sigue sin cambiar, salvo `POST /api/yo/password`.

## Cómo correr la app

1. `docker compose up -d`
2. `./mvnw clean verify` arma `target/voley-coach-0.0.1-SNAPSHOT.jar` con la web adentro.
3. Definir `JWT_SECRET` (al menos 32 bytes) y, la primera vez, `ADMIN_EMAIL` y `ADMIN_PASSWORD` (al menos 10 caracteres).
4. `java -jar target/voley-coach-0.0.1-SNAPSHOT.jar` y abrir `http://localhost:8082`. En Safari no: no guarda la cookie de la sesión en `http://localhost`, y al recargar pide login.

## Probar en la tablet

Para probar la app en una tablet antes de publicarla (decisión 52):

1. Dejar la app corriendo en la Mac en el puerto `8082`, sin cambiar `DIRECCION` (`127.0.0.1`).
2. Publicarla solo para tus dispositivos por HTTPS con `tailscale serve --bg 8082`.
   - `tailscale serve status` muestra la dirección HTTPS para abrir en la tablet.
   - `tailscale serve reset` apaga la publicación.
3. En la tablet, tener instalada la app de Tailscale con la misma cuenta, y dejar la Mac encendida.
4. **Nunca** usar `tailscale funnel`, porque abre la app a todo internet.

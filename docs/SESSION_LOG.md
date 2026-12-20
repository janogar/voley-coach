# Registro de sesiones

Una entrada breve por sesión de trabajo, escrita con `/cierre`. La más nueva va primero.

## 2026-12-20 — Aviso "Listo para usar sin internet"

- **Objetivo:** que el aviso aparezca solo cuando la app de verdad puede abrir sin red.
- **Resultado:** el hook `useAppGuardada` espera `navigator.serviceWorker.ready`, y `ProveedorSesion` muestra el aviso solo con la copia local lista y el service worker activo. Sin service worker, los entrenamientos se descargan igual pero el aviso no aparece. Se aclaró en `diseno.md`.
- **Verificaciones:** `./mvnw clean verify` y lint en verde (176 tests del backend y 494 de Vitest, 2 nuevos).
- **Pendientes:** sigue pendiente la prueba en la tablet en modo avión (`NEXT_ACTION.md`).

## 2026-12-20 — Ajustes visuales después del paso 7

- **Objetivo:** comparar la app publicada con la dirección visual elegida (decisión 67) y corregir las diferencias que aprobó el usuario.
- **Resultado:** el próximo entrenamiento del inicio muestra el tiempo total (con los bloques libres) y los minutos de cada ejercicio. La biblioteca pasa a tres columnas desde 992 px, con jugadoras, materiales y duración en una línea (`DatosEjercicio`). `MiniaturaCancha` recorta la zona libre vacía, siempre con la cancha entera (decisión 8), y en el armado y en `ElegirEjercicio` agranda las jugadoras. El fondo gris verdoso quedó como estaba.
- **Verificaciones:** `./mvnw clean verify` y lint en verde (176 tests del backend y 492 de Vitest). Revisión en navegador con una base temporal, ya borrada, en 1180×820 y 1000×760 en claro y 768×1024 en oscuro. En `localhost`, el navegador integrado abrió la app con el servidor apagado y mostró el entrenamiento descargado.
- **Publicación:** el usuario subió `desarrollo` (`7202968..c2c4408`) y se actualizó el servidor con `./scripts/actualizar.sh`.
- **Pendientes:** ninguno.

## 2026-12-20 — T55. Cierre del paso 7: revisión completa y actualización del servidor

- **Objetivo:** cerrar el paso 7 con verificación completa local, revisión visual en escritorio y tablet en navegador (salteando la tablet física por decisión del usuario), actualización del servidor con `V8__miniatura_ejercicio.sql` y comprobación de reinicio en vivo pendiente de T48.
- **Resultado:** con permiso del usuario se hizo `git push origin desarrollo` (`c7cc3b9..7202968`), se actualizó el servidor `servidor` (`<carpeta-de-la-app>`) con `./scripts/actualizar.sh` aplicando `V8__miniatura_ejercicio.sql` y se verificó la app publicada en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` (con el Funnel `<puerto-publico-otra-app>` intacto). El reinicio en vivo del servidor volvió a requerir contraseña interactiva en `sudo reboot` (`docker`/`tailscaled` `enabled` y `unless-stopped` reconfirmados). Se cerró el paso 7 moviendo T49–T55 a `docs/HISTORIAL.md`. Commit `docs: cierre del paso 7 (T55)`.
- **Verificaciones:** `npm --prefix web run lint` y `./mvnw clean verify` en verde (`176` tests backend, `485` tests Vitest en `31` archivos); Flyway V1–V8 en base temporal (`voley_review_t55`, luego borrada) y en producción (`8 - miniatura ejercicio`, `0` ejercicios); revisión visual en navegador en `1280×800`, `768×1024` y `1024×768` (modo oscuro: paleta, `Plus Jakarta Sans` e íconos locales sin pedidos externos, menú lateral/inferior y miniaturas en inicio, biblioteca, selector y armado); HTTPS en `<puerto-publico>`: `/actuator/health` `UP`, `/` `200` (`#0f766e`), `/manifest.webmanifest` `200` (`application/manifest+json`), `/sw.js` `200` (`text/javascript`), `/registerSW.js` `200` (`text/javascript`), y `<puerto-publico-otra-app>` `200`.
- **Pendientes:** revisión visual manual en modo claro en navegador/tablet (webview integrado solo en oscuro); siguen pendientes de T48 la prueba de PWA instalada en modo avión y el reinicio en vivo del servidor.

## 2026-12-20 — T54. Inicio: el próximo entrenamiento arriba, con sus ejercicios dibujados

- **Objetivo:** destacar el próximo entrenamiento arriba en la pantalla de inicio (`Inicio.tsx` / `ProximoEntrenamiento.tsx`) mostrando las canchas en miniatura (`MiniaturaCancha`) de sus bloques `EJERCICIO` (decisiones 67 y 68).
- **Resultado:** `web/src/entrenamientos/ProximoEntrenamiento.tsx` ahora carga en paralelo `GET /api/entrenamientos/{id}` para cada entrenamiento próximo del día, destaca la tarjeta (`shadow="sm"`, `padding="lg"`, botón `"Abrir en la cancha"` con `variant="filled"`) y muestra una grilla responsive con `MiniaturaCancha` y título para cada bloque `EJERCICIO` (omitiendo `LIBRE` y degradando sin errores si no hay ejercicios o falla el detalle). `web/src/Inicio.tsx` amplió el contenedor a `size="lg"` (`py="md"`) con `Stack gap="xl"` para dar espacio arriba al próximo entrenamiento manteniendo `Últimos realizados` y `Accesos rápidos` debajo. Se actualizaron y agregaron tests en `ProximoEntrenamiento.test.tsx` e `Inicio.test.tsx`. Commit `feat(web): mostrar miniaturas de ejercicios en el próximo entrenamiento del inicio`.
- **Verificaciones:** `npm --prefix web run lint` y `./mvnw clean verify` en verde (`176` tests backend, `485` tests Vitest en `31` archivos, `0` fallos). Revisión visual manual pendiente para T55.
- **Pendientes:** ninguno.

## 2026-12-20 — T53. Miniatura en cada bloque con ejercicio del armado del entrenamiento

- **Objetivo:** mostrar la cancha en miniatura (posiciones iniciales y flechas del primer movimiento, decisiones 67 y 68) en cada bloque con ejercicio dentro del armado del entrenamiento (`Entrenamiento.tsx`), reutilizando `MiniaturaCancha`.
- **Resultado:** se agregó `miniatura?: unknown` a `BloqueArmado` en `web/src/entrenamientos/armado.ts` (sin enviarla en `cuerpoDe` y limpiándola en `fusionar` y `conBiblioteca` al recibir la copia del servidor), se pasó `ejercicio.miniatura` en `agregarDeBiblioteca` y se integró `MiniaturaCancha` en cada bloque `EJERCICIO` de `web/src/paginas/Entrenamiento.tsx` (dejando `LIBRE` sin miniatura), con tests nuevos/actualizados en `armado.test.ts` y `Entrenamiento.test.tsx`. Commit `feat: miniatura de cancha en bloques de ejercicio del armado`.
- **Verificaciones:** `npm --prefix web run lint` y `./mvnw clean verify` en verde (`176` tests backend, `481` tests Vitest en `31` archivos, `0` fallos). Revisión visual manual pendiente para T55.
- **Pendientes:** ninguno.

## 2026-12-20 — T52. Miniaturas en la biblioteca y en la ventana para agregar un ejercicio

- **Objetivo:** mostrar la cancha en miniatura (posiciones iniciales y flechas del primer movimiento, decisiones 67 y 68) en cada tarjeta de la biblioteca y en cada opción de la ventana para agregar un ejercicio, con un componente SVG reutilizable y los colores actuales de la cancha (decisión 69).
- **Resultado:** se agregó `miniatura?: unknown` a `EjercicioResumen` en `web/src/ejercicios/tipos.ts`, se creó el componente SVG reutilizable `web/src/editor/MiniaturaCancha.tsx` (reutilizando `normalizarDibujo`, `resolverEstadosDePasos`, `muestrearRecorrido`, `ESTILO_RECORRIDO`, `coordenadas.ts` y `modelo.ts`), se integró en `web/src/paginas/Biblioteca.tsx` y `web/src/entrenamientos/ElegirEjercicio.tsx`, y se agregaron/actualizaron tests en `MiniaturaCancha.test.tsx`, `Biblioteca.test.tsx` y `Entrenamiento.test.tsx`. Commit `feat: miniaturas de cancha en biblioteca y selector de ejercicios (T52)`.
- **Verificaciones:** `npm --prefix web run lint` y `./mvnw clean verify` en verde (`176` tests backend, `474` tests Vitest en `31` archivos, `0` fallos). Revisión visual manual pendiente para T55.
- **Pendientes:** ninguno.

## 2026-12-20 — T51. Miniatura en la API

- **Objetivo:** guardar en cada ejercicio una versión reducida de su dibujo (`miniatura`) con posiciones iniciales y flechas del primer movimiento, rellenar los ejercicios existentes por migración y devolverla en `GET /api/ejercicios` sin el dibujo completo (decisión 68).
- **Resultado:** se creó `V8__miniatura_ejercicio.sql` (`miniatura jsonb NOT NULL` con backfill desde `dibujo`), se agregó `miniatura` a `Ejercicio`, se implementó el cálculo en `ControlDibujo` (posiciones iniciales visibles y primer movimiento con comparación numérica exacta, sin `duracionMs`, o 1 solo paso sin movimientos) y su persistencia/copia en `EjercicioService`, y se expuso con `@JsonRawValue` en `EjercicioResumenResponse` y `EjercicioRepository.listarResumenes`. Se agregaron tests unitarios en `EjercicioServiceTest` y de endpoints + migración V8 en `EjercicioControllerTest`. Commit `feat: miniatura de ejercicios en la API (T51)`.
- **Verificaciones:** `./mvnw clean test` en verde (`176` tests backend, `0` fallos).
- **Pendientes:** ninguno.

## 2026-12-20 — T50. Menú abajo en pantallas menores a 1200 px

- **Objetivo:** pasar la navegación principal (Inicio, Calendario, Biblioteca y Equipos) a una barra inferior fija con íconos en pantallas menores a 1200 px y mantener la barra lateral desde 1200 px, quitando la hamburguesa (decisión 71).
- **Resultado:** en `web/src/Marco.tsx` se usó `useMediaQuery('(min-width: 1200px)')` para montar solo `AppShell.Navbar` desde 1200 px o solo `AppShell.Footer` (64 px con `data-offset-footer` y `env(safe-area-inset-bottom)` gestionado por Mantine) por debajo de 1200 px, se creó `web/src/Marco.css` con la grilla de 4 enlaces y estilos adaptados a claro/oscuro, se quitó el `Burger` y se mantuvieron los íconos, badges offline, "Mi cuenta" y el estado activo (incluido `/entrenamientos/*` -> Calendario). Se agregaron 3 tests responsivos en `web/src/Marco.test.tsx`. Commit `feat: menú inferior en pantallas menores a 1200 px (T50)`.
- **Verificaciones:** `npm --prefix web run lint` sin errores; `./mvnw clean verify` en verde (`172` tests backend, `30` archivos / `466` tests frontend). Revisión visual real en navegador/tablet y safe area en iOS no probadas a mano.
- **Pendientes:** ninguno nuevo (dos detalles anotados en "Sin paso asignado" de `CURRENT_STATE.md`).

## 2026-12-20 — T49. Base visual: colores, tipografía e íconos

- **Objetivo:** aplicar la nueva paleta verde azulado en claro y oscuro automático, la tipografía local y los íconos locales sin conexión en el menú, los botones y las tarjetas, sin tocar los colores de la cancha ni la posición del menú (decisiones 67, 69 y 70).
- **Resultado:** se instalaron `@fontsource-variable/plus-jakarta-sans` y `lucide-react`, se configuró el tema de Mantine 9 (`teal` personalizado con `#0f766e` en claro y `#14b8a6` en oscuro, superficies `#f4f7f7`/`#ffffff` en claro y pizarra verdosa `#0f1717`/`#172223` en oscuro, `defaultColorScheme="auto"`, radios y estilos base de `AppShell`, `Card`, `Button`, `NavLink` y `Badge`) en `web/src/main.tsx`, se actualizó `theme_color` y el precache `.woff2` de la PWA (`web/vite.config.ts` y `web/index.html`), se pasaron las tarjetas de inicio y modo offline a `<Card>` y se sumaron íconos `aria-hidden` en `Marco`, `Inicio` y las vistas principales, dejando `web/src/editor/Cancha.tsx` intacto. Se actualizaron `web/src/Inicio.test.tsx` y `docs/PROJECT_MAP.md`. Commit `feat: base visual con paleta verde azulado, tipografía local e íconos (T49)`.
- **Verificaciones:** `npm --prefix web run lint` sin errores; `npm --prefix web run build` con los 3 `.woff2` de `Plus Jakarta Sans Variable` en el precache de `web/dist/sw.js` y sin CDNs externos; `./mvnw clean verify` en verde (`172` tests backend, `30` archivos / `463` tests frontend).
- **Pendientes:** ninguno nuevo (revisión visual manual en claro/oscuro en navegador/tablet queda para T55 o cuando el usuario pruebe).

## 2026-12-20 — T48. Cierre del paso 6: prueba en la app publicada

- **Objetivo:** completar la prueba de la app publicada en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` (ejercicio, entrenamiento, modo cancha, registro sin conexión y tablet física) y verificar la recuperación tras reiniciar el servidor (decisiones 20, 63, 64 y 66).
- **Resultado:** en la app publicada se crearon el ejercicio `Prueba T48` (`id=1`, armadora, punta, pelota y 2 pasos con movimiento) y el entrenamiento de hoy `Prueba T48` (`id=1`, con bloque libre `Entrada en calor` y asignaciones de `Ana Prueba` y `Bea Prueba`), y se probó el modo cancha (nombres debajo de los círculos, animación de los 2 pasos, cronómetro pausado en `09:50` y cambio de bloque). Por decisión del usuario se saltearon el registro sin conexión en navegador/tablet (no había soporte de `setOffline` en el runner y `registro` quedó en `0` filas) y el reinicio en vivo del servidor (`sudo reboot` pedía contraseña; la configuración `unless-stopped`, `docker`/`tailscaled` `enabled` y Funnels `<puerto-publico-otra-app>`/`<puerto-publico>` ya estaban verificados). Se borraron los datos de prueba en PostgreSQL dejando solo la cuenta `ADMIN`. Se cerró el paso 6 moviendo T41–T48 a `docs/HISTORIAL.md`, se abrió el paso 7 con las decisiones 67–71 y se preparó T49 en `docs/NEXT_ACTION.md`. Commit `docs: cierre del paso 6 (T48) y paso 7 aprobado`.
- **Verificaciones:** `./mvnw clean test` en verde (`172` tests del backend, `0` fallos); verificación por SSH en PostgreSQL de los datos creados (`ejercicio`, `entrenamiento`, `bloque`, `asignacion`) y posterior limpieza (`usuario=1` `ADMIN` `debe_cambiar_password=f`, resto de tablas en `0`); `GET /registerSW.js` devolvió `200` sin errores de consola en este navegador (sin acceso a `navigator.serviceWorker` por falta de `page.evaluate`).
- **Pendientes:** quedaron anotados en `CURRENT_STATE.md` (`"Listo para usar sin internet"` depende solo de la copia local aunque falle `sw.js`, fallo/no inspección de `sw.js` en navegadores integrados y cancelación `status: 0` del primer `GET /api/entrenamientos` tras el login) y en `NEXT_ACTION.md` la verificación pendiente de PWA en modo avión y reinicio en vivo del servidor.

## 2026-12-20 — T48. Cierre del paso 6 (en curso)

- **Objetivo:** dar de alta el primer usuario `ADMIN` en el servidor, acompañar la prueba real en la tablet en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` y comprobar la recuperación tras reiniciar el servidor (decisiones 20, 63, 64 y 66).
- **Resultado:** con permiso del usuario se conectó por SSH a `servidor` (`<carpeta-de-la-app>`), se creó el primer `ADMIN` (`<correo-personal>`) mediante `.env`, se vaciaron `ADMIN_EMAIL` y `ADMIN_PASSWORD` de `.env` (`chmod 600`) y se recreó `voley-coach-prod-app-1` sin credenciales temporales en el entorno. El usuario completó el primer inicio de sesión con cambio de contraseña (`debe_cambiar_password = f`). La sesión se cerró a medias dejando T48 abierta con su avance en `docs/NEXT_ACTION.md`. Commit `docs: avance de T48 y cierre de sesión 2026-12-20`.
- **Verificaciones:** en el servidor `voley-coach-prod-app-1` y `voley-coach-prod-postgres-1` `Up (healthy)` con `unless-stopped`, `docker` y `tailscaled` en `enabled`, `tailscale funnel status` con `<puerto-publico-otra-app>` y `<puerto-publico>` activos, `http://127.0.0.1:8082/actuator/health` y `https://<servidor>.<tailnet>.ts.net:<puerto-publico>/actuator/health` en `UP`, y fila `ADMIN` confirmada en tabla `usuario` (`debe_cambiar_password = f`). Localmente `./mvnw clean test` en verde (172 tests del backend).
- **Pendientes:** en T48 queda pendiente la prueba completa en la tablet (instalar PWA, crear entrenamiento, modo cancha y registro sin conexión con sincronización) y el reinicio del servidor con verificación de recuperación automática y persistencia de datos.

## 2026-12-20 — T47. Publicar con Tailscale Funnel y comprobar el acceso por HTTPS

- **Objetivo:** publicar `http://127.0.0.1:8082` en Tailscale Funnel puerto `<puerto-publico>` de forma persistente, comprobar el acceso externo por HTTPS sin afectar el Funnel en `<puerto-publico-otra-app>` y actualizar la sección 7 de `docs/DESPLIEGUE.md` (decisiones 20 y 64).
- **Resultado:** con permiso del usuario se conectó por SSH a `servidor` (`<usuario>@<ip-del-servidor>`, Tailscale `<version>`, `OperatorUser: <usuario>`), se confirmó `<puerto-publico>` libre y se publicó `tailscale funnel --bg --https=<puerto-publico> --yes http://127.0.0.1:8082` en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>`. Se actualizó la sección 7 de `docs/DESPLIEGUE.md` con la URL, comandos de publicación/estado/desactivación por puerto y advertencia de no usar `tailscale funnel reset`. Commit `docs: publicar con Tailscale Funnel en <puerto-publico> y cerrar T47`.
- **Verificaciones:** `tailscale funnel status` mostró ambos Funnels activos (`<puerto-publico-otra-app>` -> `127.0.0.1:<puerto-otra-app>` intacto y `<puerto-publico>` -> `127.0.0.1:8082`); `docker ps` confirmó `voley-coach-prod-postgres-1` sin puertos al host (`5432/tcp` interno). Desde fuera del servidor con `curl` por HTTPS: `https://<servidor>.<tailnet>.ts.net:<puerto-publico>/actuator/health` devolvió `200` (`UP`), `/` devolvió `200` (`Voley Coach`), `/manifest.webmanifest` devolvió `200` (JSON válido), `/registerSW.js` devolvió `HTTP/2 200` y `https://<servidor>.<tailnet>.ts.net` (`<puerto-publico-otra-app>`) siguió respondiendo `HTTP/2 200` (`content-length: 1517`). Localmente `./mvnw clean test` en verde (172 tests del backend).
- **Pendientes:** ninguno.

## 2026-12-20 — T46. Preparar el servidor y primera instalación

- **Objetivo:** medir memoria libre, disco libre y puertos ocupados en el servidor, y hacer la primera instalación de `voley-coach-prod` sin acceso desde internet (decisiones 63, 65 y 66).
- **Resultado:** con autorización del usuario se hizo `git push origin desarrollo` (`2b89c83..c7cc3b9`) y se instaló en `servidor` (`<usuario>@<ip-del-servidor>`): creada Deploy Key dedicada de solo lectura `<clave-ssh>` con alias `Host <alias-ssh>` en `<configuracion-ssh>` (sin tocar `<clave-ssh>` de `<otro-repositorio>`), clonado `desarrollo` en `<carpeta-de-la-app>`, creado `.env` (`chmod 600`, `DB_PASSWORD` y `JWT_SECRET` aleatorios con `openssl rand -base64 48`, `PUERTO=8082`, `ADMIN_EMAIL`/`ADMIN_PASSWORD` vacíos) y levantado con `./scripts/actualizar.sh --sin-pull`. Mediciones: RAM disponible <medida> antes / <medida> después (<medida> totales); disco `/` <medida> libres (<medida>) antes / <medida> (<medida>) después (<medida> totales); puerto `8082` libre (ahora usado por la app), `<puerto-publico>` y `<puerto-de-reserva>` libres para T47, `<puerto-publico-otra-app>` en uso por Funnel de `app-entrenamiento` (`127.0.0.1:<puerto-otra-app>`). Sin cambios de código en el repo local. Commit `docs: cierre de sesión 2026-12-20`.
- **Verificaciones:** en el servidor `voley-coach-prod-postgres-1` (`5432/tcp` interno, sin puertos al host) y `voley-coach-prod-app-1` (`127.0.0.1:8082->8082/tcp`, confirmado con `docker ps` y `ss -tuln`) saludables, `http://127.0.0.1:8082/actuator/health` devolvió `UP`, 12 tablas de la app con 0 filas y 7 migraciones Flyway aplicadas, `tailscale funnel status` intacto. Localmente `./mvnw clean test` en verde (172 tests del backend).
- **Pendientes:** ninguno.

## 2026-12-20 — T45. Script de actualización y guía de despliegue

- **Objetivo:** crear el script manual de actualización (probado en la Mac) y la guía de despliegue con los pasos de instalación y operación (decisiones 63 y 65).
- **Resultado:** creados `scripts/actualizar.sh` (ejecutable: verifica `.env` y herramientas, valida `docker-compose.prod.yml` con `config -q`, corre `git pull --ff-only` salvo `--sin-pull` y revalida, reconstruye y levanta con `docker compose --env-file .env -f docker-compose.prod.yml up -d --build`, espera `/actuator/health` = `UP` con timeout configurable `ESPERA_SALUD_SEGUNDOS` y ante fallo imprime estado y últimos 80 logs de `app` saliendo con código `1`) y `docs/DESPLIEGUE.md` (requisitos, clonado, `.env`, primer arranque, actualización manual, operación/logs/salud, referencia a Tailscale Funnel para T47 y aviso de que no hay copias de seguridad). Sin cambios en archivos existentes ni en `docker-compose.yml`. Commit `chore: agregar script de actualización y guía de despliegue (T45)`.
- **Verificaciones:** `bash -n scripts/actualizar.sh` OK; en la Mac con `--sin-pull`: sin `.env` (`exit=1`), con `.env.example` vacío (`exit=1`), con `JWT_SECRET=corto` y `ESPERA_SALUD_SEGUNDOS=15` (`exit=1`, mostró estado y logs de `app`), y con `.env` válido y volumen limpio (`exit=0`, `/actuator/health` `UP`); entorno de prueba limpiado con `down -v` y `.env` eliminado. `./mvnw clean test` en verde (172 tests del backend). No se corrieron los de la web, que no cambió.
- **Pendientes:** ninguno.

## 2026-12-20 — T44. Imagen y compose del servidor

- **Objetivo:** crear la imagen Docker de la app (backend + web), el compose de producción aparte del de desarrollo y el ejemplo de `.env`, probados en la Mac (decisión 63).
- **Resultado:** creados `Dockerfile` (multi-etapa: `eclipse-temurin:21-jdk-noble` con `libatomic1` para Node `v26.13.1` de `frontend-maven-plugin`, y runtime `eclipse-temurin:21-jre-alpine` con usuario no root `app` y `HEALTHCHECK` `GET /actuator/health`), `.dockerignore`, `docker-compose.prod.yml` (`name: voley-coach-prod`, `postgres:18` sin puerto publicado al host, `app` escuchando en `0.0.0.0:8082` interno y publicado solo en `127.0.0.1:${PUERTO:-8082}:8082`, exigiendo `DB_PASSWORD` y `JWT_SECRET` sin valores por defecto) y `.env.example`. Sin cambios en `.gitignore`, `application.properties`, `pom.xml`, `src/` ni `docker-compose.yml`. Commit `chore: agregar imagen Docker y compose de producción (T44)`.
- **Verificaciones:** `docker compose -f docker-compose.prod.yml config` rechazó arrancar sin `DB_PASSWORD` o `JWT_SECRET` (3 casos); stack levantado en la Mac con `.env` temporal: `postgres` y `app` `healthy`, `GET /actuator/health` `UP`, `GET /` 200 con la SPA compilada, `POST /api/auth/login` 200 con JWT del primer admin, `id` como `uid=100(app)`, `postgres` sin puertos publicados y `app` solo en `127.0.0.1:8082`; entorno de prueba limpiado con `down -v`. `./mvnw clean test` en verde (172 tests del backend). No se corrieron los de la web, que no cambió.
- **Pendientes:** ninguno.

## 2026-12-19 — T43. Borrado diario de los refresh tokens vencidos o revocados

- **Objetivo:** eliminar todos los días a las 04:00 (hora de Argentina) los refresh tokens vencidos o revocados sin tocar los activos ni los reemplazados todavía vigentes sin revocar (decisiones 19 y 62).
- **Resultado:** habilitado `@EnableScheduling` en `VoleyCoachApplication`, agregada `borrarVencidosORevocados` en `RefreshTokenRepository` en una sola consulta JPQL y `limpiarVencidosORevocados()` en `RefreshTokenService` con `@Scheduled(cron = "0 0 4 * * *", zone = "America/Argentina/Buenos_Aires")`, más 3 tests en `RefreshTokenServiceTest` (casos de borrado/conservación y detección de reutilización, borde exacto `vence_en == instante` y registro real en `ScheduledTaskHolder`). Sin migraciones ni cambios en `web/`. Commit `feat: borrado diario de refresh tokens vencidos o revocados (T43)`.
- **Verificaciones:** `./mvnw clean test` en verde (172 tests del backend; 3 nuevos respecto a los 169 previos). No se corrieron los de la web, que no cambió.
- **Pendientes:** ninguno.

## 2026-12-19 — T42. Límite de intentos en el cambio de contraseña

- **Objetivo:** limitar los intentos con contraseña actual incorrecta en `POST /api/yo/password` sumándolos al mismo contador que el login (decisión 61).
- **Resultado:** extraídos `contarFallo` y `reiniciar` en `BloqueoService`, y aplicado el control en `PasswordService.cambiar` con `@Transactional(noRollbackFor = DatosInvalidosException.class)` (403 con bloqueo vigente sin mirar la contraseña, 400 contando el fallo sin `LOGIN_FALLIDO`, reinicio en cambio correcto, sesiones abiertas intactas). Actualizados y agregados tests en `PasswordControllerTest` y `BloqueoServiceTest`. Sin cambios en `YoController`, migraciones ni `web/`. Commit `feat: límite de intentos en el cambio de contraseña (T42)`.
- **Verificaciones:** `./mvnw clean test` en verde (169 tests del backend; 6 nuevos respecto a los 163 previos). No se corrieron los de la web, que no cambió.
- **Pendientes:** ninguno.

## 2026-12-19 — T41. Definir las tareas del paso 6

- **Objetivo:** dividir el paso 6 (publicación en el servidor) en tareas, acordar las dudas de despliegue y dejar lista la primera.
- **Resultado:** lista T42 a T48 en `CURRENT_STATE.md`, decisiones 61 a 66 en `DECISIONS.md` (el usuario descartó las copias de seguridad, decisión 65), copia diaria quitada de `diseno.md` y T42 preparada en `NEXT_ACTION.md`. Se tomó como referencia el despliegue de la app Entrenamiento. Sin cambios de código. Commit `docs: tareas del paso 6 (T41)`.
- **Verificaciones:** `./mvnw clean test` en verde (163 tests del backend). No se corrieron los de la web, que no cambió.
- **Pendientes:** subir el código a GitHub antes de T46 (el push lo hace el usuario).

## 2026-12-19 — T40. Cierre del paso 5: revisión y prueba a mano, también sin internet

- **Objetivo:** verificar de punta a punta el paso 5 (decisiones 53 a 60) con prueba a mano online y sin conexión, corregir detalles menores si aparecían y cerrar el paso 5 en la hoja de ruta.
- **Resultado:** sin cambios de código (no aparecieron fallos en la prueba a mano en tablet física por Tailscale HTTPS, que también validó dibujo libre, pantalla completa y Wake Lock). Cerrado el paso 5 en `CURRENT_STATE.md`, movidas las tareas T32–T40 a `HISTORIAL.md` y preparada T41 en `NEXT_ACTION.md`. Commit `chore: cierre del paso 5 (T40)`.
- **Verificaciones:** `./mvnw clean verify` en verde (`BUILD SUCCESS`: 163 tests del backend y 463 de Vitest en 30 archivos; 626 tests en total), `npm run lint` sin errores y prueba manual completa en tablet (con y sin conexión).
- **Pendientes:** ninguno.

## 2026-12-19 — T39. Últimos realizados en el inicio

- **Objetivo:** mostrar en el inicio la sección "Últimos realizados" con los últimos 5 entrenamientos en estado `REALIZADO` (fecha, equipo y objetivo opcional), ordenados del más reciente al más antiguo y con enlace directo a `/entrenamientos/:id/registro` (decisión 58).
- **Resultado:** creado `web/src/entrenamientos/UltimosRealizados.tsx` reutilizando `GET /api/entrenamientos?desde=<hoy-365>&hasta=<hoy>`, `trasGuardar`, `fechaLarga`, estado vacío claro y reintento ante error; montado en `web/src/Inicio.tsx` debajo de `ProximoEntrenamiento`; agregados 7 tests en `web/src/entrenamientos/UltimosRealizados.test.tsx` y actualizados/ampliados los de `web/src/Inicio.test.tsx` (+2 tests). Actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y preparada T40 en `NEXT_ACTION.md`.
- **Verificaciones:** `npm run lint` sin errores; `./mvnw clean verify` en verde (`BUILD SUCCESS`: 163 tests del backend y 463/463 de Vitest en 30 archivos; 626 tests en total). Sin prueba manual en navegador.
- **Pendientes:** ninguno.

## 2026-12-19 — T38. Tiempos del cronómetro en el registro

- **Objetivo:** guardar localmente por usuario y entrenamiento los tiempos medidos con el cronómetro por bloque en modo cancha y prellenar con ellos `minutosReales` al abrir el registro (online y `modo-offline`), sin pisar valores guardados o editados a mano y limpiándolos al cerrar sesión o cambiar de usuario.
- **Resultado:** ampliada la base IndexedDB en `web/src/offline/copiaLocal.ts` (v3) con el almacén `tiemposCronometro` (por usuario y entrenamiento, marca `aplicados`, ocultado al vencer sesión y borrado al cerrar sesión o cambiar de usuario); agregados `milisegundosAMinutosReales`, `tiemposIniciales`, `alCambiarTiempos` y captura en vivo al desmontar/ocultar en `web/src/entrenamientos/useCronometroBloques.ts`; conectada la carga y persistencia secuencial registrada con `registrarGuardado` en `web/src/paginas/ModoCancha.tsx`; agregado el prellenado de bloques vacíos (respetando valores guardados incluido `0`, editados o borrados a mano, cancelados y conflictos 409) en `web/src/paginas/Registro.tsx`, tanto online como en `modo-offline`, más tests en Vitest. Actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y preparada T39 en `NEXT_ACTION.md`.
- **Verificaciones:** `npm run lint` sin errores; `./mvnw clean verify` en verde (`BUILD SUCCESS`: 163 tests del backend y 454/454 de Vitest en 29 archivos; 617 tests en total). Sin prueba manual en navegador/tablet.
- **Pendientes:** ninguno.

## 2026-12-19 — T37. Avisos: cambios sin enviar, cierre de sesión con pendientes y choque entre dispositivos

- **Objetivo:** mostrar el aviso visible "Cambios sin enviar" cuando hay registros pendientes (online y en `modo-offline`), pedir confirmación antes de cerrar sesión con pendientes y ofrecer la resolución completa ante choque `409` entre dispositivos (sin combinar versiones).
- **Resultado:** agregado `registrosEnConflicto` a `web/src/offline/contexto.ts` y `ProveedorSesion.tsx`, y respaldo de `registroBase` desde la copia local en `guardarRegistroPendiente` (`copiaLocal.ts`); en `Marco.tsx` y `VistaOffline.tsx` se agregó el badge "Cambios sin enviar", el modal de confirmación al cerrar sesión con cambios pendientes (cancelar conserva todo; confirmar cierra y borra), el aviso con enlace directo a registros en conflicto en `Marco` y etiquetas de estado en `VistaOffline`; en `Registro.tsx` se completó la resolución ante `409` permitiendo elegir entera la versión de este dispositivo o la ya guardada (sin combinar), preservando el estado deseado y limpiando el pendiente. Actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y preparada T38 en `NEXT_ACTION.md`.
- **Verificaciones:** `npm run lint` sin errores; `./mvnw clean verify` en verde (`BUILD SUCCESS`: 163 tests del backend y 445/445 de Vitest en 29 archivos; 608 tests en total). Sin prueba manual en navegador.
- **Pendientes:** ninguno.

## 2026-12-19 — T36. Registro sin conexión

- **Objetivo:** descargar los registros junto con la copia local, guardar cambios del registro en un almacén aparte del dispositivo, enviarlos automáticamente en orden al volver la red y abrir el registro desde `ModoCancha`, `VistaOffline` y `modo-offline`.
- **Resultado:** ampliada la base IndexedDB en `web/src/offline/copiaLocal.ts` (v2) con almacenes `registros` y `registrosPendientes` (retención de planificados `hoy..+14`, realizados de hoy y entrenamientos con pendientes de días anteriores; ocultado al vencer sesión y borrado al cerrar o cambiar de usuario) y conteos en `web/src/offline/contexto.ts`; ampliado `web/src/offline/sincronizar.ts` con envío ordenado de pendientes (conserva ante error de red y marca conflicto en `409` sin frenar los siguientes) y descarga conjunta de entrenamientos y registros; habilitada la ruta `/entrenamientos/:id/registro` en `modo-offline` en `RequiereSesion.tsx` y coordinado el envío automático en `ProveedorSesion.tsx`; adaptado `Registro.tsx` para guardado local-first, carga/edición offline y fallback de red; agregados accesos `Abrir registro` en `ModoCancha.tsx` y `VistaOffline.tsx`. Actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y preparada T37 en `NEXT_ACTION.md`.
- **Verificaciones:** `npm run lint` sin errores; `./mvnw clean verify` en verde (163 tests del backend y 437/437 de Vitest en 29 archivos; 600 tests en total). Sin prueba manual en navegador.
- **Pendientes:** ninguno.

## 2026-12-19 — T35. Asistencia y notas por jugadora en la pantalla de registro

- **Objetivo:** agregar la sección de asistencia y notas individuales por jugadora en la pantalla de registro con conexión (`/entrenamientos/:id/registro`).
- **Resultado:** integrada la lista de `jugadoras` en el `Borrador` de `web/src/paginas/Registro.tsx` (eliminando el `jugadorasRef` temporal de T34), con jugadoras activas y dadas de baja con datos (`De baja`, `N.º` y puesto vía `NOMBRES_PUESTO`), controles desmarcables `Presente` / `Ausente` / `Tarde`, botón **Todas presentes**, nota individual desplegable con un toque (`Nota` / `Con nota`, validación de hasta 2000 caracteres y recorte), guardado automático secuencial, solo lectura en `CANCELADO` y recarga en `409`; agregados 5 tests nuevos y ampliados 2 existentes en `web/src/paginas/Registro.test.tsx` (21 tests en el archivo). Actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y preparada T36 en `NEXT_ACTION.md`.
- **Verificaciones:** `npm --prefix web run lint` sin errores; 163 tests del backend y build frontend en verde en `./mvnw clean verify`; 428/428 tests de Vitest en verde con `npm --prefix web test` (591 tests en total; el paso `npm-test` dentro de Maven tuvo timeouts intermitentes de 5 s en tests ajenos a T35 por carga en paralelo).
- **Pendientes:** ninguno.

## 2026-12-19 — T34. Pantalla de registro con conexión

- **Objetivo:** crear la pantalla de registro con conexión (bloques hechos/minutos reales, nota general, marcar como realizado y volver a planificado), conectarla desde el calendario y el armado y dejar el armado de solo lectura cuando el entrenamiento está realizado.
- **Resultado:** agregado `REALIZADO` y los tipos de registro en `web/src/entrenamientos/tipos.ts`; creada `web/src/paginas/Registro.tsx` en `/entrenamientos/:id/registro` (guardado automático con cola secuencial, preservación de `jugadoras`, manejo de 409 con recarga, cambio entre `PLANIFICADO` y `REALIZADO`, y solo lectura en `CANCELADO`); actualizados `Calendario.tsx` (badge/etiqueta `Realizado`, acceso `Registro`, ocultar cancelar/reactivar cuando está realizado) y `Entrenamiento.tsx` (badge `Realizado`, botón `Abrir registro`, aviso y plan de solo lectura sin pedir plantel); agregados 19 tests de Vitest (`Registro.test.tsx`, `Calendario.test.tsx` y `Entrenamiento.test.tsx`). Actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y preparada T35 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde (163 tests del backend y 423 de Vitest, 0 fallos, 0 errores) y `npm run lint` sin errores.
- **Pendientes:** ninguno.

## 2026-12-19 — T33. Registro en la API

- **Objetivo:** agregar el estado `REALIZADO`, la API del registro de entrenamientos (`GET`/`PUT /api/entrenamientos/{id}/registro`), el bloqueo del plan cuando está realizado y el impedimento de borrar jugadoras con datos en un registro.
- **Resultado:** creada la migración `V7__registro.sql` (`REALIZADO` en `entrenamiento` y tablas `registro`, `registro_bloque`, `registro_jugadora`); agregados `Asistencia`, `Registro`, `RegistroBloque`, `RegistroJugadora`, `RegistroRepository`, los DTOs de registro, `RegistroService` y `RegistroController`; agregado `REALIZADO` en `EstadoEntrenamiento`, bloqueo del plan en `EntrenamientoService` (409 en `PUT`, actualizar bloque, cancelar y reactivar; duplicar y borrar permitidos) y `tieneRegistro` en `JugadoraRepository`/`EquipoService` (409 al borrar jugadora con asistencia o notas); agregados tests en `RegistroControllerTest`, `EntrenamientoControllerTest` y `EquipoControllerTest`; actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y preparada T34 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean test` en verde (163 tests del backend, 0 fallos, 0 errores).
- **Pendientes:** ninguno.

## 2026-12-19 — T31. Cierre del paso 4: revisión y prueba a mano en modo avión

- **Objetivo:** revisar en conjunto el paso 4 (T25–T30) y validar a mano la app con red y en modo avión para cerrar el paso 4.
- **Resultado:** revisión completa de T25–T30 contra decisiones 45–52 sin fallos en código; prueba en celular por Tailscale HTTPS (instalación PWA y uso en modo avión) y prueba end-to-end de modo avión real apagando y volviendo a prender el servidor local en `:8082` (recarga desde Service Worker, `VistaOffline`, redirección de rutas, modo cancha completo con cronómetro y dibujo libre, cierre de sesión sin red y revocación del refresh token en PostgreSQL al reconectar). Cerrado el paso 4 en `CURRENT_STATE.md` (tareas T24–T31 movidas a `HISTORIAL.md`) y preparada T32 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde (150 tests del backend y 404 de Vitest en 28 archivos) y `npm run lint` sin errores.
- **Pendientes:** chequeo menor en tablet física (pantalla completa en Android, Wake Lock prolongado y dibujo táctil con dedo/lápiz), ya que la prueba en dispositivo se realizó en celular.

## 2026-12-19 — T30. Uso sin conexión: entrar sin red, ver los entrenamientos descargados y abrir el modo cancha desde la copia

- **Objetivo:** permitir entrar sin red sin contraseña cuando existe una copia local visible, mostrar la lista de entrenamientos descargados sin opciones de creación/edición y abrir el modo cancha desde IndexedDB.
- **Resultado:** extendidos `contexto.ts` y `ProveedorSesion.tsx` con estado `modo-offline` (al fallar `renovar()` con `status === 0` y copia visible sin logout pendiente), reintento manual y recuperación automática con `online`; creada `VistaOffline.tsx` en `web/src/offline/`; actualizada la guardia `RequiereSesion.tsx` para limitar el modo sin conexión a `/` y `/entrenamientos/:id/cancha`; adaptado `ModoCancha.tsx` para leer desde `leerEntrenamientoLocal` sin pedidos a la red (y como respaldo ante fallo de red en sesión normal); agregados tests con `fake-indexeddb` en `ProveedorSesion.test.tsx`, `VistaOffline.test.tsx` y `ModoCancha.test.tsx`; actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y preparada T31 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde (150 tests del backend y 404 de Vitest en 28 archivos, 21 nuevos); `npm run lint` sin errores. Sin probar a mano en tablet en modo avión (corresponde a T31).
- **Pendientes:** ninguno.

## 2026-12-19 — T29. Descarga de los próximos entrenamientos, aviso sin internet y cierre de sesión sin red

- **Objetivo:** descargar en IndexedDB los próximos entrenamientos planificados (`hoy` a `+14` días, de todos los equipos), mostrar el aviso "Listo para usar sin internet", sincronizar automáticamente y resolver el cierre de sesión sin red con revocación pendiente en el servidor.
- **Resultado:** instaladas `idb` y `fake-indexeddb` en `web/`; creados `copiaLocal.ts`, `logoutPendiente.ts`, `sincronizar.ts`, `contexto.ts` y sus tests en `web/src/offline/`; integrado en `ProveedorSesion.tsx` (sincronización al abrir, volver a la app y recuperar la red sin corridas solapadas; ocultado al vencer la sesión; borrado al cerrar sesión o cambiar de usuario; y completado de logout pendiente antes de `renovar()` y al reconectar) y aviso "Listo para usar sin internet" en `Marco.tsx`; ampliado `ProveedorSesion.test.tsx`; actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y `HISTORIAL.md`, y preparada T30 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde (150 tests del backend y 383 de Vitest, 19 nuevos); `npm run lint` sin errores. Sin probar a mano en tablet en modo avión (corresponde a T31).
- **Pendientes:** ninguno.

## 2026-12-19 — T28. App instalable y tiempo límite en los pedidos de la web

- **Objetivo:** hacer instalable la web como PWA con app shell cacheado (sin cachear `/api/*`) y agregar tiempo límite a los pedidos de la web.
- **Resultado:** instalada `vite-plugin-pwa`, creados los íconos opacos (`icono.svg`, `pwa-192x192.png`, `pwa-512x512.png`, `apple-touch-icon.png`) en `web/public/`, configurado el manifiesto en español, meta tags de iOS y service worker (`registerType: 'autoUpdate'`, `NavigationRoute` excluyendo `/api` y `/actuator`, sin `runtimeCaching`) en `web/vite.config.ts` y `web/index.html`; registrado el MIME `application/manifest+json` para `.webmanifest` en `SpaConfig.java` con tests en `SpaConfigTest.java`; agregado timeout de 15 s con `AbortController` y limpieza de timers en `web/src/api/cliente.ts` + `errorDeTiempoAgotado()` en `web/src/api/errores.ts` con tests en `cliente.test.ts`; actualizados `PROJECT_MAP.md`, `CURRENT_STATE.md` y `HISTORIAL.md`, y preparada T29 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde (150 tests del backend y 364 de Vitest, 7 nuevos); `npm run lint` sin errores; inspeccionado `web/dist/` (manifiesto, íconos y `sw.js`). Instalación en tablet/iPad y MIME en Tomcat sin probar a mano.
- **Pendientes:** ninguno.

## 2026-12-19 — T27. Dibujo a mano alzada sobre la cancha

- **Objetivo:** sumar al modo cancha el dibujo temporal a mano alzada sobre la cancha con dedo, lápiz o mouse (decisión 47).
- **Resultado:** creados `trazosLibres.ts` (conversión de coordenadas al espacio `28 × 15`, 3 colores contrastados y helpers de path SVG) y `CapaDibujoLibre.tsx` (capa `<svg>` con Pointer Events y `touch-action: none`, y barra `BarraDibujoLibre` con selector de colores, deshacer y borrar todo) con sus tests en `CapaDibujoLibre.test.tsx`; integrado en `ModoCancha.tsx` solo en bloques con ejercicio (conviviendo con animación, cronómetro y pantalla completa, con borrado automático al cambiar de bloque o salir y sin persistencia en el servidor); ampliado `ModoCancha.test.tsx` y actualizado `PROJECT_MAP.md`; T28 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde (148 tests del backend y 359 de Vitest, 13 nuevos); `npm run lint` sin errores. Interacción táctil con dedo y lápiz en tablet/iPad sin probar a mano.
- **Pendientes:** ninguno.

## 2026-12-19 — T26. Cronómetro por bloque, pantalla completa y pantalla siempre encendida

- **Objetivo:** sumar al modo cancha el cronómetro por bloque (decisiones 45 y 46), el botón de pantalla completa y mantener la pantalla encendida mientras está abierto.
- **Resultado:** creado `useCronometroBloques.ts` (funciones puras y hook con cuenta regresiva, tiempo de más `+MM:SS`, cuenta hacia arriba sin duración, pausa y conservación por bloque al cambiar de bloque) con sus tests; integrado en `ModoCancha.tsx` en la barra inferior de bloques de ejercicio y libres, junto con el botón de pantalla completa en la barra superior sincronizado por `fullscreenchange` (fondo explícito y modal de notas dentro del contenedor para mantenerse visible en pantalla completa) y Screen Wake Lock con liberación al desmontar y readquisición por `visibilitychange` (ambas APIs degradan sin romper cuando faltan o fallan); actualizados `ModoCancha.test.tsx` y `PROJECT_MAP.md`; T27 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde (148 tests del backend y 346 de Vitest, 14 nuevos); `npm run lint` sin errores. Fullscreen y Wake Lock en dispositivo real sin probar a mano.
- **Pendientes:** ninguno.

## 2026-12-19 — T25. Modo cancha

- **Objetivo:** implementar la pantalla de modo cancha para explicar el entrenamiento bloque a bloque, extraer el hook de reproducción compartido, agregar los accesos desde el inicio y el armado, y documentar la prueba en tablet.
- **Resultado:** creada la ruta `/entrenamientos/:id/cancha` fuera de `Marco` (`ModoCancha.tsx`) con navegación manual, cancha ajustada a ancho y alto (`28 × 15`) con nombres y puestos numerados, controles táctiles de reproducción, notas bajo botón en bloques con ejercicio, vista grande en bloques libres, estados (cargando, vacío, no encontrado, error y cancelado) y espera de guardados pendientes; extraído `useReproduccion.ts` y reutilizado en `AnimacionBloque.tsx`; agregados los accesos "Abrir en la cancha" en `Entrenamiento.tsx` y `ProximoEntrenamiento.tsx`; actualizada la estructura y agregada la guía "Probar en la tablet" en `PROJECT_MAP.md`; T26 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde (148 tests del backend y 332 de Vitest, 20 nuevos); `npm run lint` sin errores. Ajuste visual en tablet y `tailscale serve` sin probar a mano.
- **Pendientes:** ninguno.

## 2026-12-19 — T23. Cierre del paso 3: revisión y prueba a mano

- **Objetivo:** probar a mano en el navegador todo lo hecho en el paso 3 y corregir los detalles que aparecieran.
- **Resultado:** flujo completo probado, sin bugs graves. Con el visto bueno del usuario se corrigieron tres puntos: el calendario y el inicio esperan el guardado al salir del armado (`guardadoPendiente.ts`), la vista de mes entra en la tablet y los nombres de equipo no se parten, y la animación del bloque numera los puestos repetidos (P1, P2). El usuario decidió dejar como está que la API acepte entrenamientos para equipos archivados. Paso 3 terminado y pasado a `HISTORIAL.md`; T24 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 148 tests del backend y 312 de Vitest, 7 nuevos; `npm run lint` sin errores. Prueba a mano en Chromium con PostgreSQL, en una base aparte (`voley_prueba`), en anchos de computadora y de tablet emulados; no se probó en una tablet real.
- **Pendientes:** posible 500 de la API si se borra un dato mientras otro pedido lo usa (visto en el código, sin reproducir).

## 2026-12-19 — T22. Inicio: próximo entrenamiento y accesos rápidos

- **Objetivo:** que el inicio muestre el próximo entrenamiento y lleve a las pantallas principales.
- **Resultado:** componente `ProximoEntrenamiento`, que busca desde hoy hasta 365 días adelante, saca los cancelados y muestra todos los del primer día que quede, cada uno con un enlace para abrirlo; si no hay ninguno, lleva al calendario. Carga y reintenta por separado del saludo. El inicio suma accesos rápidos a Calendario, Biblioteca y Equipos. Sin cambios en la API. `PROJECT_MAP.md` actualizado y T23 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 148 tests del backend y 305 de Vitest, 12 nuevos; `npm run lint` sin errores. No se probó a mano en el navegador: queda para T23.
- **Pendientes:** ninguno.

## 2026-12-19 — T21. Nombres reales en los bloques y animación

- **Objetivo:** asignar jugadoras del equipo a los círculos del ejercicio de un bloque y ver su animación con esos nombres.
- **Resultado:** migración `V6` con las asignaciones; el `PUT` del entrenamiento las guarda y las controla, "Actualizar desde la biblioteca" conserva las que siguen siendo válidas, y duplicar las copia solo al mismo equipo (también las de jugadoras dadas de baja). Borrar una jugadora asignada da 409. En la web, cada bloque con ejercicio tiene un selector por jugadora del dibujo y una ventana con la animación y los nombres debajo de los círculos. `PROJECT_MAP.md` actualizado y T22 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 148 tests del backend y 293 de Vitest; `npm run lint` sin errores. No se probó a mano en el navegador: los tests reemplazan el dibujo de la cancha, así que falta ver cómo quedan los nombres.
- **Pendientes:** con un puesto repetido en el dibujo, la cancha no muestra cuál es "Punta 1" y cuál "Punta 2".

## 2026-12-19 — T20. Armado del entrenamiento

- **Objetivo:** hacer la pantalla donde se arma un entrenamiento con sus bloques, sobre la API de T18.
- **Resultado:** página `/entrenamientos/:id`, que se abre con "Abrir" desde el menú del calendario. Se editan fecha, hora y objetivo; se agregan bloques de la biblioteca (en una ventana con los filtros que ya existían) o libres, y se ordenan, editan, quitan y actualizan desde la biblioteca. Muestra el tiempo total y los materiales. Se guarda sola, con un pedido a la vez: toma los ids de los bloques nuevos sin perder lo editado durante el guardado, y ante un 409 avisa y ofrece cargar la versión guardada. `PROJECT_MAP.md` actualizado y T21 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 137 tests del backend y 263 de Vitest, 62 nuevos; `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** al volver enseguida al calendario puede verse el dato anterior hasta recargar; y, como en el editor, si falla el guardado al salir no hay aviso.

## 2026-12-19 — Arreglo: el editor guarda al salir

- **Objetivo:** que no se pierda el último cambio al salir del editor de ejercicios, un problema visto al preparar T20.
- **Resultado:** al salir hacia otra pantalla de la web, `Editor` manda en el momento lo que falta guardar. Si hay un guardado en curso, espera su versión y después manda lo que cambió. Después de un 409 no guarda, para no pisar la otra versión.
- **Verificaciones:** `./mvnw clean verify` en verde: 137 tests del backend y 201 de Vitest, 5 nuevos; `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** cerrar o recargar la pestaña antes del guardado automático todavía pierde el último cambio, y si falla el guardado al salir no hay aviso.

## 2026-12-19 — T19. Calendario en la web

- **Objetivo:** hacer la pantalla del calendario sobre la API de T18.
- **Resultado:** ítem "Calendario" en el menú y página `/calendario`, con vista por semana y por mes en una grilla propia y filtro por equipo. Al tocar un entrenamiento se abre un menú con duplicar, cancelar o reactivar y borrar con confirmación. Carpeta nueva `web/src/entrenamientos/` con las funciones de fechas en hora local y una sola ventana para crear y duplicar. Al guardar, si el entrenamiento no quedaría a la vista, el calendario va a su fecha y quita el filtro. `PROJECT_MAP.md` actualizado y T20 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 137 tests del backend y 196 de Vitest, 53 nuevos; `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** el reemplazo de `ResizeObserver` para los tests quedó solo en `Calendario.test.tsx`; y, visto al preparar T20, el editor pierde el último cambio si se sale antes de que se guarde solo.

## 2026-12-18 — T18. Entrenamientos en la API

- **Objetivo:** hacer la parte del backend de los entrenamientos y sus bloques, que usan el calendario (T19) y el armado (T20).
- **Resultado:** migración `V5__entrenamientos.sql` (tablas `entrenamiento` y `bloque`) y los 9 endpoints de `/api/entrenamientos` en `EntrenamientoController` y `EntrenamientoService`. El bloque guarda su copia del ejercicio, y los cambios llevan número de versión. Un equipo con entrenamientos ya no se puede borrar (409). `PROJECT_MAP.md` actualizado y T19 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean test` en verde: 137 tests del backend, 21 nuevos. No se probó a mano, y los 409 por dos guardados en el mismo instante no tienen un test propio.
- **Pendientes:** la API permite crear entrenamientos para un equipo archivado; no está decidido si debe impedirlo.

## 2026-12-18 — T17. Equipos en la web

- **Objetivo:** hacer las pantallas de equipos y plantel sobre la API de T16.
- **Resultado:** ítem "Equipos" en el menú, lista en `/equipos` y plantel en `/equipos/:id`, con crear, editar, archivar o dar de baja (reversibles) y borrar con confirmación. Carpeta nueva `web/src/equipos/` con los dos formularios. Si una acción falla, se ve el error y se recarga la lista. `PROJECT_MAP.md` actualizado y T18 preparada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 116 tests del backend y 143 de Vitest, 38 nuevos; `npm run lint` sin errores. No se probó a mano.
- **Pendientes:** ninguno.

## 2026-12-18 — T16. Equipos y jugadoras en la API

- **Objetivo:** hacer la parte del backend de los equipos y su plantel, cada uno visible solo para su dueño.
- **Resultado:** migración `V4__equipos.sql` (tablas `equipo` y `jugadora`) y los 12 endpoints de `/api/equipos` en `EquipoController` y `EquipoService`: crear, listar, ver, modificar, archivar o dar de baja (reversibles) y borrar. Lo ajeno da 404. `PROJECT_MAP.md` actualizado. En el mismo cierre se commiteó T15, que había quedado sin commit.
- **Verificaciones:** `./mvnw clean test` en verde: 116 tests del backend, 17 nuevos en `EquipoControllerTest`. No se probó a mano.
- **Pendientes:** ninguno.

## 2026-12-18 — T15. Tareas del paso 3

- **Objetivo:** definir las tareas del paso 3 (equipos, jugadoras, entrenamientos y calendario).
- **Resultado:** tareas T16 a T23 en `CURRENT_STATE.md`, decisiones 37 a 44 en `DECISIONS.md`, `diseno.md` al día con ellas y T16 preparada en `NEXT_ACTION.md`. Esta entrada y el commit se hicieron en el cierre de T16.
- **Verificaciones:** solo documentos; no se corrieron tests.
- **Pendientes:** ninguno.

## 2026-12-18 — T14. Cierre del paso 2: revisión y prueba a mano

- **Objetivo:** levantar la aplicación completa con PostgreSQL, revisar y probar a mano todo el flujo de biblioteca y editor del paso 2, corregir ajustes chicos si aparecían y cerrar el paso 2.
- **Resultado:** paso 2 terminado. Se probó a mano el flujo completo en `http://localhost:8082` con PostgreSQL usando un usuario `COACH` temporal (eliminado junto con su ejercicio al terminar): biblioteca (alta, edición, conflicto `409`, búsqueda, filtros por objetivo/nivel/jugadoras/material, duplicado y borrado con confirmación) y editor completo (jugadoras, coach, materiales, aros de básquet en fondos libres, varillas enganchadas y reparto equitativo, tapes, flechas, zonas con medidas, texto, pasos, visibilidad por paso, recorridos rectos y curvos, reproducción, deshacer/rehacer, duplicar con pasos, rotar, grilla `0,5 m`, atajos, guardado automático y persistencia tras recarga). No aparecieron bugs funcionales que requirieran cambios de código.
- **Verificaciones:** `./mvnw clean verify` en verde: 99 tests del backend y 105 de Vitest (12 archivos); `npm run lint` sin errores; recorrido manual completo en el navegador con 0 errores de consola y sin errores HTTP inesperados (salvo el `409` provocado en la prueba de conflicto).
- **Pendientes:** tres observaciones menores anotadas en "Problemas conocidos" > "Sin paso asignado".

## 2026-12-18 — T13. Herramientas de edición

- **Objetivo:** agregar al editor deshacer y rehacer, duplicar, rotar, alinear a la grilla y atajos de teclado.
- **Resultado:** creado `web/src/editor/historial.ts` (pila pura de hasta 50 estados) y extendidos `coordenadas.ts`, `modelo.ts`, `Cancha.tsx`, `Paleta.tsx` y `Editor.tsx` con barra compacta (`Deshacer`, `Rehacer`, `Alinear a la grilla` a `0,5 m`), duplicado de elementos conservando propiedades y estado en todos los pasos, rotación en `±15°` para elementos rotables (`zona`, `tape` zona, `carrito`, `texto` y `cono`) aplicada en Konva, integración con el autoguardado y reinicio al recargar, atajos de teclado (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`/`Ctrl+Y`, `Ctrl/Cmd+D`, `Delete`/`Backspace`, `R`/`Shift+R`, `G`, `Espacio`, `←`/`→`, `Escape`) bloqueados en campos de texto y los de edición durante reproducción, tests de Vitest y actualización de `PROJECT_MAP.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 99 tests del backend y 105 de Vitest (12 archivos); `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** ninguno.

## 2026-12-18 — T12. Pasos y animación

- **Objetivo:** agregar al editor múltiples pasos con herencia de posiciones y visibilidad, recorridos rectos o curvos diferenciados por tipo y controles de reproducción animada.
- **Resultado:** creados `web/src/editor/animacion.ts` y `web/src/editor/BarraPasos.tsx`, y extendidos `modelo.ts`, `Cancha.tsx`, `Paleta.tsx` y `Editor.tsx` con alta, orden y borrado de pasos preservando el estado efectivo, duración editable (`0,3` a `10 s`), ocultar/mostrar elementos por paso (atenuados en edición, ocultos al reproducir), 5 tipos de recorrido con manejador de curva Bézier y botón `Recto`, reproducción con `requestAnimationFrame` (reproducir/pausar, paso a paso, repetir y velocidades `0,5×` a `2×`), autoguardado, tests de Vitest y actualización de `PROJECT_MAP.md`. Se adelantó el acuerdo de diseño para T13 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 99 tests del backend y 94 de Vitest (11 archivos; 9 nuevos); `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** ninguno.

## 2026-12-18 — T11. Marcas

- **Objetivo:** agregar al editor las marcas sobre la cancha (tapes de línea y zona, flechas, zonas de color y texto) con controles de tamaño, color, trazo y orden de capas.
- **Resultado:** extendidos `web/src/editor/` (`modelo.ts`, `Paleta.tsx`, `Cancha.tsx`) y `web/src/paginas/Editor.tsx` con los 4 tipos de marcas (`tape` línea/zona, `flecha`, `zona`, `texto`), paletas de color por tipo, manejadores arrastrables en extremos y esquinas con vista previa, controles de ancho/alto en metros, trazo de flecha y texto/tamaño, capas ordenadas (zonas y tapes debajo de jugadoras y materiales; flechas y textos encima), tests de Vitest y actualización de `PROJECT_MAP.md`. Se adelantó el acuerdo de diseño para T12 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 99 tests del backend y 85 de Vitest (5 nuevos); `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** ninguno.

## 2026-12-17 — T10. Materiales

- **Objetivo:** agregar al editor el resto de los materiales físicos (carritos de pelotas, conos, aros en el piso, aros de básquet fijos en los fondos y varillas en la red con enganche y reparto a distancias iguales).
- **Resultado:** extendidos `web/src/editor/` (`modelo.ts`, `Paleta.tsx`, `Cancha.tsx`) y `web/src/paginas/Editor.tsx` con los 5 materiales, selector de 5 colores para conos y aros, enganche de `aroBasquet` al centro del fondo libre (máximo 2, salto al otro fondo si está libre), enganche de `varilla` a la red (`y = 9`) y botón "Repartir varillas" (`9 * i / (n + 1)`), más tests de Vitest y actualización de `PROJECT_MAP.md`. Se adelantó el acuerdo de diseño para T11 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 99 tests del backend y 80 de Vitest (7 nuevos); `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** ninguno.

## 2026-12-17 — T9. Editor base

- **Objetivo:** abrir el editor de ejercicios en `/ejercicios/:id` con cancha horizontal en Konva, jugadoras y pelotas en un solo paso y guardado automático.
- **Resultado:** instaladas `konva` y `react-konva`; creados `web/src/editor/` (`coordenadas.ts`, `modelo.ts`, `Cancha.tsx`, `Paleta.tsx`) y `web/src/paginas/Editor.tsx` (pantalla sin barra lateral, agregar por clic o arrastre, selección y borrado con botón o tecla Supr, guardado automático a los 2 s y 409 con "Cargar la versión guardada"); conectada la ruta `/ejercicios/:id` y el botón "Abrir" desde la biblioteca; actualizado `PROJECT_MAP.md`. Se adelantó el acuerdo de diseño para T10 en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 99 tests del backend y 73 de Vitest (17 nuevos); `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** ninguno.

## 2026-12-17 — T8. Biblioteca en la web

- **Objetivo:** la pantalla de la biblioteca sobre la API de T7, con el menú de la app.
- **Resultado:** menú (`Marco`: barra lateral con Inicio y Biblioteca y "Mi cuenta" arriba a la derecha), biblioteca en `/ejercicios` con búsqueda (sin importar tildes) y filtros por objetivo, nivel, hasta N jugadoras y materiales; crear y editar los datos en una ventana (con un 409 avisa y carga la versión guardada), duplicar y borrar con confirmación. `pedir` acepta PUT y DELETE. Las etiquetas se escriben separadas por coma (`TagsInput` de Mantine necesita `ResizeObserver`, que jsdom no trae).
- **Verificaciones:** `./mvnw clean verify` en verde: 99 tests del backend y 56 de Vitest (20 nuevos); `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** tres puntos chicos anotados en `CURRENT_STATE.md` ("Sin paso asignado").

## 2026-12-17 — T7. Ejercicios en la API

- **Objetivo:** la parte del backend de la biblioteca: guardar, listar, ver, modificar, duplicar y borrar ejercicios, cada uno solo para su dueño.
- **Resultado:** migración `V3` (tabla `ejercicio`, dibujo en `jsonb`), los seis endpoints de `/api/ejercicios`, `ControlDibujo` (control liviano y cálculo de jugadoras y materiales) y versión con `@Version` (409). Aprobado por el usuario: el PUT sin dibujo conserva el que había, las etiquetas repetidas se guardan una vez, la copia recorta el nombre y no el sufijo, y los 400 por JSON mal formado dicen "Revisá los datos…" en toda la API.
- **Verificaciones:** `./mvnw clean test` en verde: 99 tests (20 nuevos). No se probó con la app corriendo ni el 409 de dos guardados exactamente simultáneos.
- **Pendientes:** ninguno.

## 2026-12-17 — T6. Definir las tareas del paso 2

- **Objetivo:** dividir el paso 2 (editor de ejercicios y biblioteca) en tareas y acordar las dudas del editor.
- **Resultado:** lista T6 a T14 aprobada y escrita en `CURRENT_STATE.md`, con lo que queda para después. Decisiones 28 a 36 (área de dibujo, orientación, elementos ocultos, curvas, datos del ejercicio, control del dibujo, guardado automático, borrado y tablet). `diseno.md` actualizado y T7 descrita en `NEXT_ACTION.md`, con los límites de los datos y los tipos de elemento aprobados.
- **Verificaciones:** sin cambios de código. `./mvnw clean test` en verde: 79 tests.
- **Pendientes:** ninguno.

## 2026-12-17 — T5. Cierre del paso 1: revisión y prueba a mano

- **Objetivo:** probar la app como un usuario, revisar el código del paso 1 y cerrar el paso.
- **Resultado:** paso 1 terminado. La prueba a mano pasó completa. La revisión dejó 14 puntos; el usuario eligió corregir 5: sesiones que sobrevivían a un reseteo (al renovar y al entrar), mensaje de datos inválidos y botón del ojo en español, `JWT_SECRET` en `launch.json` y un comentario. Decisión 27.
- **Verificaciones:** `./mvnw clean verify` en verde: 79 tests del backend y 36 de la web. `npm run lint` sin errores. Forzando la coincidencia con un reseteo, antes sobrevivían 20 de 150 sesiones al renovar y 150 de 150 al entrar; ahora, ninguna. El arranque de `launch.json` se probó con el mismo comando en otro puerto, no desde el panel. La web no se volvió a recorrer a mano después de los arreglos.
- **Pendientes:** pedidos de la web sin tiempo límite (paso 4) y refresh tokens que no se borran (paso 6).

## 2026-12-17 — T4. Login, sesión y cambio de contraseña en la web

- **Objetivo:** que la web pida login, mantenga la sesión y permita cambiar la contraseña, adaptando la app Entrenamiento.
- **Resultado:** cliente de la API propio, sesión recuperada al recargar, páginas de login, cambio de contraseña y no encontrada, e inicio con el nombre del usuario. La API rechaza una contraseña nueva igual a la actual. Decisión 26. A diferencia de Entrenamiento, los pedidos a `/api/auth/` van sin el token (con uno vencido, cerrar sesión daría 401) y cerrar sesión espera la renovación en curso.
- **Verificaciones:** `./mvnw clean verify` en verde: 75 tests del backend y 36 de la web. `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** dos puntos vistos de paso (ver "Problemas conocidos"). La prueba a mano queda para T5.

## 2026-12-17 — T3. Contraseñas, bloqueos, auditoría y alta de coaches

- **Objetivo:** completar en la API el manejo de contraseñas y cuentas, adaptado de la app Entrenamiento.
- **Resultado:** migración `V2`, `POST /api/yo/password`, los cinco endpoints de `/api/usuarios` y `GET /api/auditoria`. Decisión 25. A diferencia de Entrenamiento, el rol se controla solo en `SecurityConfig`, los fallos simultáneos se cuentan todos (bloqueo de fila) y una cuenta con bloqueo manual no puede cambiar su contraseña. No se auditan los intentos con un email inexistente ni contra una cuenta inactiva o ya bloqueada.
- **Verificaciones:** `./mvnw clean test` en verde: 74 tests. No se probó a mano con la app corriendo ni se comprobó con git que Entrenamiento siga sin cambios.
- **Pendientes:** cinco puntos vistos de paso (ver "Problemas conocidos"). T4 queda acordada en `NEXT_ACTION.md`.

## 2026-12-17 — T2. Usuarios y login en la API

- **Objetivo:** tener usuarios, login con renovación de sesión y el primer administrador, adaptados de la app Entrenamiento.
- **Resultado:** migración `V1` (`usuario` y `refresh_token`), `POST /api/auth/login`, `/refresh` y `/logout`, `GET /api/yo`, reglas de acceso y `PrimerAdmin`. El margen de 60 segundos usa una columna propia, `reemplazado_en`, separada de `revocado_en`. Decisiones 23 y 24. T3 queda acordada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 42 tests del backend y 3 de Vitest. Con la app corriendo contra una base temporal en Docker: sin `JWT_SECRET` no arranca, el administrador inicial entra, `/api/yo` da 403 con el cambio pendiente y su rol al sacar la marca a mano, y el token reemplazado funciona dentro del margen y cierra todas las sesiones después.
- **Pendientes:** la app no arranca desde el panel de vista previa sin `JWT_SECRET` en el entorno, y el margen de 60 segundos después de cerrar sesión (ver "Problemas conocidos").

## 2026-12-17 — T1. Esqueleto del proyecto

- **Objetivo:** dejar el backend, la base y la web funcionando vacíos, con la estructura de la app Entrenamiento.
- **Resultado:** proyecto Maven (`com.voleycoach`, Spring Boot 4.1, Java 21), PostgreSQL 18 propio en Docker (puerto 5434), Flyway sin migraciones, web con Mantine y página de prueba que consulta `/actuator/health`, y la web incluida en el jar. Decisiones 16 a 22. Repositorio privado `janogar/voley-coach` creado y conectado como `origin`, sin subir nada. Primer commit de la rama `desarrollo`.
- **Verificaciones:** `./mvnw clean verify` en verde: 5 tests del backend y 3 de Vitest; lint sin errores. Con la app corriendo contra la base de Docker, la página mostró "Servidor conectado" y la consola no tuvo errores.
- **Pendientes:** ninguno. T2 queda acordada en `NEXT_ACTION.md`.

## 2026-12-17 — Diseño inicial y forma de trabajo

- **Objetivo:** definir la app y traer la forma de trabajo y la seguridad de la app Entrenamiento.
- **Resultado:** `diseno.md` con pantallas, datos y etapas; skills, agentes y documentos de trabajo; análisis de la seguridad reutilizable en `REUTILIZAR_SEGURIDAD.md`. Sin código ni commits.
- **Verificaciones:** la seguridad se revisó leyendo el código; no se corrieron los tests de la otra app.
- **Pendientes:** acordar las propuestas de T1 (`NEXT_ACTION.md`).

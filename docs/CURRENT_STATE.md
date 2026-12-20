# Estado actual

En qué punto está el proyecto. Se actualiza al cerrar cada tarea, en el mismo commit.

**Última actualización:** 2026-12-20, se cerró T47 (publicación con Tailscale Funnel en <puerto-publico> y comprobación por HTTPS). Siguiente: T48.

## Resumen

- **Paso actual:** 6 (publicación en el servidor).
- **Tarea actual:** T48, cierre del paso 6: prueba en la tablet con la dirección real y reinicio del servidor (ver `NEXT_ACTION.md`).
- **Rama de trabajo:** `desarrollo`. Repositorio privado `janogar/voley-coach` conectado como `origin` (subido hasta T45, `c7cc3b9`) y clonado en el servidor (`<carpeta-de-la-app>`).
- **Tests:** 172 del backend en verde en `./mvnw clean test` (2026-12-20, T47); 463 de Vitest en verde (en `./mvnw clean verify`) y `npm run lint` sin errores (2026-12-19, T40; sin cambios en `web/` desde entonces).

## Hoja de ruta

| Paso | Qué incluye | Estado |
|---|---|---|
| 1 | Base del proyecto, usuarios y login | Terminado el 2026-12-17 |
| 2 | Editor de ejercicios animado y biblioteca | Terminado el 2026-12-18 |
| 3 | Equipos, jugadoras, entrenamientos y calendario | Terminado el 2026-12-19 |
| 4 | Modo cancha y uso sin conexión | Terminado el 2026-12-19 |
| 5 | Registro: qué se hizo, asistencia y notas | Terminado el 2026-12-19 |
| 6 | Publicación en el servidor | En curso |

## Paso 6: tareas

Aprobadas el 2026-12-19, con las decisiones 61 a 66.

- [x] **T41.** Definir las tareas del paso 6. Hecho: decisiones 61 a 66 y lista de tareas del paso 6 (T41 a T48) aprobadas el 2026-12-19.
- [x] **T42.** Límite de intentos en el cambio de contraseña (decisión 61). Hecho: `PasswordService.cambiar` suma al mismo contador que el login vía `BloqueoService` con `noRollbackFor = DatosInvalidosException.class`, bloquea por 15 minutos con 403 al llegar a 5 errores seguidos sin cerrar sesiones abiertas y reinicia el contador al cambiar bien; 6 tests nuevos de integración, commit real y concurrencia.
- [x] **T43.** Borrado diario de los refresh tokens vencidos o revocados (decisión 62). Hecho: `@EnableScheduling` en `VoleyCoachApplication`, consulta única `borrarVencidosORevocados` en `RefreshTokenRepository` y método `limpiarVencidosORevocados()` programado a las 04:00 `America/Argentina/Buenos_Aires` en `RefreshTokenService`, conservando los vigentes y los reemplazados todavía vigentes sin revocar (decisión 19); 3 tests nuevos en `RefreshTokenServiceTest`.
- [x] **T44.** Imagen y compose del servidor (decisión 63). Hecho: `Dockerfile` multi-etapa (build JDK 21 noble con `libatomic1` y runtime JRE 21 alpine sin root y con `HEALTHCHECK` a `/actuator/health`), `.dockerignore`, `docker-compose.prod.yml` (`voley-coach-prod`, `postgres:18` sin puerto publicado, `app` solo en `127.0.0.1:${PUERTO:-8082}:8082` exigiendo `DB_PASSWORD` y `JWT_SECRET`) y `.env.example`, probados y limpiados en la Mac.
- [x] **T45.** Script de actualización, probado en la Mac, y guía de despliegue (decisión 63). Hecho: `scripts/actualizar.sh` (ejecutable, valida `.env` y `docker-compose.prod.yml`, `git pull --ff-only` opcional con `--sin-pull`, `up -d --build` y espera `/actuator/health` = `UP` mostrando estado y logs si falla; probado y limpiado en la Mac) y `docs/DESPLIEGUE.md` (instalación, `.env`, actualización manual, logs/salud, Tailscale Funnel en T47 y sin copias de seguridad según decisión 65).
- [x] **T46.** Preparar el servidor: medir memoria y disco libres, ver qué puertos están ocupados y hacer la primera instalación, todavía sin acceso desde internet. Hecho: RAM disponible <medida> antes / <medida> después (<medida> totales), disco `/` <medida> libres (<medida>) antes / <medida> (<medida>) después (<medida> totales), `8082`/`<puerto-publico>`/`<puerto-de-reserva>` libres y `<puerto-publico-otra-app>` ocupado por Funnel de `app-entrenamiento` (`127.0.0.1:<puerto-otra-app>`); Deploy Key dedicada de solo lectura `<alias-ssh>` (`<clave-ssh>`, sin tocar `<otro-repositorio>`), repo clonado en `<carpeta-de-la-app>`, `.env` (`600`), base vacía (12 tablas con 0 filas y 7 migraciones Flyway) y `voley-coach-prod` saludable escuchando solo en `127.0.0.1:8082` (`UP`), con PostgreSQL sin puertos al host.
- [x] **T47.** Publicar con Tailscale Funnel (decisiones 20 y 64) y comprobar el acceso por HTTPS. Hecho: publicado `http://127.0.0.1:8082` de forma persistente en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` con `tailscale funnel --bg --https=<puerto-publico>`, comprobado desde fuera por HTTPS (`/actuator/health` `UP`, SPA `/`, `/manifest.webmanifest` y `/registerSW.js` en `200`), confirmado el Funnel de `app-entrenamiento` en `<puerto-publico-otra-app>` intacto y PostgreSQL sin puertos al host, y actualizada la sección 7 de `docs/DESPLIEGUE.md`.
- [ ] **T48.** Cierre del paso 6: prueba en la tablet con la dirección real (instalar, entrar, modo cancha y registro sin conexión) y reinicio del servidor. Pide permiso para entrar al servidor.

**Queda para después:** despliegue automático, pantallas de usuarios y de auditoría, los problemas "Sin paso asignado" y lo pospuesto de los pasos anteriores.

## Problemas conocidos

### Con las pantallas de administración

- `GET /api/usuarios` no dice quién está bloqueado; la pantalla de usuarios, que se hace cuando haya más coaches, lo va a necesitar.
- `GET /api/auditoria` devuelve todos los eventos, sin paginar.

### Sin paso asignado

- En la biblioteca, cuando ningún ejercicio coincide con la búsqueda, no hay un botón para limpiar los filtros.
- Si borrar un ejercicio falla (por ejemplo, porque ya no existe), la biblioteca muestra el error pero no recarga la lista.
- El build de la web avisa que hay archivos de más de 500 kB.
- En la biblioteca, en Chromium aparece un pequeño triángulo blanco debajo de los NativeSelect de Objetivo y Nivel, superpuesto sobre la fila de Material.
- En el editor con ventana de 980×985, al bajar por la barra lateral hasta las propiedades del elemento seleccionado scrollea toda la página y la cancha sale de pantalla.
- En la prueba manual en Chromium, cerrar sesión y confirmar el borrado de un ejercicio registraron net::ERR_ABORTED puntuales en el monitor de red (aunque el servidor completó ambas operaciones).
- La API permite crear un entrenamiento, o duplicarlo, para un equipo archivado, aunque la web no lo ofrece. En T23 el usuario decidió dejarlo así por ahora.
- En el editor y en el armado del entrenamiento, cerrar o recargar la pestaña antes del guardado automático pierde el último cambio, y si al salir hacia otra pantalla falla el guardado (el que se hace al salir o el que estaba en curso) no hay aviso.
- jsdom no trae `ResizeObserver`, que usa el `SegmentedControl` de Mantine: `Calendario.test.tsx` y `Entrenamiento.test.tsx` lo reemplazan cada uno por su cuenta; conviene pasarlo a `web/src/test/setup.ts`.
- Si se borra un ejercicio, una jugadora o un equipo justo mientras otro pedido lo está usando, la API podría responder 500 en lugar de 404 o 409: `EntrenamientoService` y `EquipoService.crearJugadora` no capturan el error de la base. Visto al leer el código, sin reproducir; muy improbable con un solo usuario.
- En `web/dist/sw.js`, los íconos y `manifest.webmanifest` aparecen duplicados en la lista de precache de Workbox (solapamiento entre `globPatterns`, `includeAssets` y el manifiesto).
- `npm install` / `npm ci` muestra el aviso `deprecated glob@11.1.0` proveniente de las dependencias de `vite-plugin-pwa`.
- En `web/src/Inicio.test.tsx`, el caso 'el logout falla' deja `voley_coach_logout_pendiente` en `localStorage` para los tests siguientes del mismo archivo; conviene limpiar `localStorage` en `web/src/test/setup.ts` o en el test.
- Al correr `./mvnw clean verify`, algunos tests de Vitest (`Inicio.test.tsx`, `Calendario.test.tsx`) pueden fallar de forma intermitente por el timeout por defecto de 5000 ms bajo carga en paralelo, aunque pasan corriendo `npm test` directo.
- En modo sin conexión, al abrir `/entrenamientos/:id/registro`, `Marco` sigue mostrando los enlaces de navegación online (que al tocarlos redirigen a `/` por `RequiereSesion`).
- `npm ci` durante el build informa 4 vulnerabilidades moderadas en dependencias de `web/`.

### Se dejan así

Revisados en T5; el usuario decidió no cambiarlos.

- Si un token se reemplazó hace menos de 60 segundos, cerrar la sesión con el nuevo no anula el viejo hasta que pasa ese minuto (margen de la decisión 19).
- Safari no guarda la cookie `voley_refresh`, que es `Secure`, en `http://localhost`: ahí recargar lleva al login. Comprobado en Safari 27.2 con una cookie de los mismos atributos. Solo afecta al desarrollo; la app publicada va por HTTPS.

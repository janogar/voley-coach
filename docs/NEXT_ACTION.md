# Próxima acción

La próxima sesión empieza acá.

## T28. App instalable y tiempo límite en los pedidos de la web

Quinta tarea del paso 4. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 4: tareas"). Hace que la web sea instalable como PWA en iPad, tablet Android y notebook con ícono y apertura sin red (app shell cacheado por service worker), y agrega tiempo límite a los pedidos de la web (problema conocido del paso 4). La descarga de entrenamientos y el uso sin conexión de datos llegan en T29 y T30.

### Qué hacer

- Leer las decisiones 2, 6 y 52, y en `diseno.md` la sección 7 (funcionamiento sin conexión).
- Instalar la librería aprobada `vite-plugin-pwa` en `web/` (`CURRENT_STATE.md`, "Librerías aprobadas").
- Configurar PWA en `web/vite.config.ts` y `web/index.html`:
  - Manifiesto web en español (`name`, `short_name`, `lang: 'es'`, `display: 'standalone'`, `start_url: '/'`, `theme_color`, `background_color`).
  - Íconos de la app en `web/public/` (p. ej. SVG y PNG 192×192, 512×512 y `apple-touch-icon` 180×180 para iPad/iOS, además de las meta tags `apple-mobile-web-app-*` en `index.html`).
  - Service worker (estrategia de precache del app shell generado por Vite, sin cachear respuestas de `/api/*` ni `/actuator/*`, y con fallback de navegación a `index.html` excluyendo `/api/` y `/actuator/`).
  - Verificar en backend (`SecurityConfig.java`, `SpaConfig.java` y sus tests si corresponde) que `manifest.webmanifest`, `sw.js`, `workbox-*.js` e íconos públicos se sirvan correctamente sin pedir autenticación y con los headers adecuados.
- Tiempo límite en los pedidos de la web (`web/src/api/cliente.ts` y `web/src/api/cliente.test.ts`):
  - Agregar un timeout razonable (p. ej. 15 s) usando `AbortController` en `pedir`, `renovar` y `cerrarSesion`, limpiando siempre el temporizador al terminar y devolviendo un error claro en español ante vencimiento (sin dejar pantallas colgadas cargando con mala señal).
- Tests: verificar timeout y limpieza en `cliente.test.ts`, configuración/rutas públicas en backend si se tocaron, y que el build de Vite genera manifiesto, íconos y service worker.

### Archivos

- `web/package.json`, `web/package-lock.json`, `web/vite.config.ts`, `web/index.html`, `web/public/` (íconos) y `web/src/main.tsx` (si se registra explícitamente el SW).
- `web/src/api/cliente.ts`, `web/src/api/cliente.test.ts` (y `web/src/api/errores.ts` si hace falta mensaje específico).
- `src/main/java/com/voleycoach/config/SecurityConfig.java`, `SpaConfig.java` y sus tests (solo si hace falta permitir archivos públicos de la PWA).
- `docs/PROJECT_MAP.md` y `docs/CURRENT_STATE.md` (al cerrar).

### Terminado cuando

- El build genera el manifiesto web, los íconos (incluido `apple-touch-icon`) y el service worker precacheando el app shell sin cachear `/api/*`.
- Los archivos de la PWA se sirven correctamente desde Spring Boot sin exigir login.
- Los pedidos de `web/src/api/cliente.ts` cortan al superar el tiempo límite con un error claro en español y sin dejar timers colgando.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Descarga/almacenamiento local de entrenamientos en IndexedDB (`idb`), aviso "Listo para usar sin internet" y cierre de sesión sin red (T29).
- Entrar sin red y abrir el modo cancha desde la copia local (T30).
- Prueba a mano en la tablet en modo avión (T31) y librerías no aprobadas.

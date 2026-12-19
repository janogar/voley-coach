# Estado actual

En qué punto está el proyecto. Se actualiza al cerrar cada tarea, en el mismo commit.

**Última actualización:** 2026-12-19, se cerró T30 (uso sin conexión: entrada sin red, entrenamientos descargados y modo cancha desde la copia local). Siguiente: T31.

## Resumen

- **Paso actual:** 4 (modo cancha y uso sin conexión).
- **Tarea actual:** T31, cierre del paso 4: revisión y prueba a mano en la tablet, también en modo avión (ver `NEXT_ACTION.md`).
- **Rama de trabajo:** `desarrollo`. Repositorio privado `janogar/voley-coach` conectado como `origin`; todavía no se subió nada.
- **Tests:** 150 del backend y 404 de Vitest en verde con `./mvnw clean verify`, y `npm run lint` sin errores (2026-12-19, T30).

## Hoja de ruta

| Paso | Qué incluye | Estado |
|---|---|---|
| 1 | Base del proyecto, usuarios y login | Terminado el 2026-12-17 |
| 2 | Editor de ejercicios animado y biblioteca | Terminado el 2026-12-18 |
| 3 | Equipos, jugadoras, entrenamientos y calendario | Terminado el 2026-12-19 |
| 4 | Modo cancha y uso sin conexión | En curso |
| 5 | Registro: qué se hizo, asistencia y notas | Pendiente |
| 6 | Publicación en el servidor y copias de seguridad | Pendiente |

## Paso 4: tareas

Aprobadas por el usuario el 2026-12-19, con las decisiones 45 a 52. Las de los pasos 5 y 6 se definen al empezar cada paso. Las de los pasos 1 a 3 están en `HISTORIAL.md`.

- [x] **T24.** Definir las tareas del paso 4. Hecho: decisiones 45 a 52 y lista de tareas del paso 4 (T24 a T31) aprobadas el 2026-12-19.
- [x] **T25.** Modo cancha: pantalla propia sin menú, con acceso desde el inicio y el armado; bloques con anterior y siguiente, animación con nombres (reproducir, pausar, paso a paso, repetir y velocidad) y cancha ajustada al ancho y al alto. Incluye la guía para abrir la app en la tablet. Hecho: `ModoCancha.tsx` en `/entrenamientos/:id/cancha` fuera de `Marco`, hook `useReproduccion.ts` compartido con `AnimacionBloque.tsx`, accesos "Abrir en la cancha" en `Entrenamiento.tsx` y `ProximoEntrenamiento.tsx`, y guía para la tablet en `PROJECT_MAP.md`.
- [x] **T26.** Cronómetro por bloque, pantalla completa y pantalla siempre encendida. Hecho: `useCronometroBloques.ts` (cuenta regresiva con tiempo de más sin sonido, cuenta hacia arriba sin duración, arranque manual, pausa, reinicio y tiempo conservado por bloque), barra del cronómetro en `ModoCancha.tsx`, botón de pantalla completa (Fullscreen API + `fullscreenchange`) y Screen Wake Lock con liberación al salir y readquisición al volver visible, ambos con degradación silenciosa.
- [x] **T27.** Dibujo a mano alzada sobre la cancha, con el dedo o un lápiz: tres colores, deshacer y borrar todo. Hecho: `trazosLibres.ts` y `CapaDibujoLibre.tsx` (capa SVG `28 × 15` con Pointer Events y `touch-action: none`, tres colores —rojo, azul y amarillo—, deshacer y borrar todo) integrados en `ModoCancha.tsx` solo en bloques con ejercicio, conviviendo con animación, cronómetro y pantalla completa, con borrado automático al cambiar de bloque o salir y sin guardar en el servidor.
- [x] **T28.** App instalable: ícono, instalación en la tablet y apertura sin red; tiempo límite en los pedidos de la web. Hecho: `vite-plugin-pwa`, íconos opacos en `web/public/`, manifiesto en español y SW con precache del app shell sin cachear `/api/*` ni `/actuator/*`, MIME `application/manifest+json` para `.webmanifest` en `SpaConfig.java`, y timeout de 15 s con `AbortController` y limpieza de timers en `web/src/api/cliente.ts` + `errorDeTiempoAgotado()`.
- [x] **T29.** Descarga de los próximos entrenamientos, aviso "Listo para usar sin internet" y cierre de sesión sin red. Hecho: instaladas `idb` y `fake-indexeddb`, capa offline en `web/src/offline/` (`copiaLocal.ts`, `logoutPendiente.ts`, `sincronizar.ts`, `contexto.ts`), integración en `ProveedorSesion.tsx` (descarga automática al abrir, volver a la app y recuperar la red; ocultado al vencer sesión; borrado al salir o cambiar de usuario; y logout pendiente antes de `renovar()` y al reconectar) y aviso "Listo para usar sin internet" en `Marco.tsx`.
- [x] **T30.** Uso sin conexión: entrar sin red, ver los entrenamientos descargados y abrir el modo cancha desde la copia. Hecho: estado `modo-offline` y `reintentarConexion` en `web/src/sesion/contexto.ts` y `ProveedorSesion.tsx` (entrada sin red con copia visible, reintento manual y recuperación automática con `online`), vista `web/src/offline/VistaOffline.tsx`, guardia en `RequiereSesion.tsx` que restringe el modo sin conexión a `/` y `/entrenamientos/:id/cancha`, y carga desde `leerEntrenamientoLocal` en `ModoCancha.tsx` (en modo sin conexión o ante fallo de red con copia visible).
- [ ] **T31.** Cierre del paso 4: revisión y prueba a mano en la tablet, también en modo avión.

**Librerías aprobadas:** `vite-plugin-pwa` (T28), `idb` (T29) y `fake-indexeddb`, solo para los tests (T29).

**Queda para después:** asistencia, notas, tiempos reales, envío de cambios pendientes y aviso si dos dispositivos cambiaron lo mismo (paso 5); publicación en el servidor (paso 6); crear o editar sin conexión y guardar los dibujos a mano (sin paso asignado).

## Problemas conocidos

### Paso 6 (antes de publicar)

- `POST /api/yo/password` no limita los intentos con la contraseña actual incorrecta.
- Los refresh tokens vencidos o revocados nunca se borran de la base.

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

### Se dejan así

Revisados en T5; el usuario decidió no cambiarlos.

- Si un token se reemplazó hace menos de 60 segundos, cerrar la sesión con el nuevo no anula el viejo hasta que pasa ese minuto (margen de la decisión 19).
- Safari no guarda la cookie `voley_refresh`, que es `Secure`, en `http://localhost`: ahí recargar lleva al login. Comprobado en Safari 27.2 con una cookie de los mismos atributos. Solo afecta al desarrollo; la app publicada va por HTTPS.

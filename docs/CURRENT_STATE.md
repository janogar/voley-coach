# Estado actual

En qué punto está el proyecto. Se actualiza al cerrar cada tarea, en el mismo commit.

**Última actualización:** 2026-12-20, se cerró T54 (inicio: el próximo entrenamiento arriba, con sus ejercicios dibujados). Siguiente: T55 (cierre del paso 7: revisión completa, prueba en la tablet y actualización del servidor).

## Resumen

- **Paso actual:** 7 (aspecto nuevo, con los ejercicios en miniatura).
- **Tarea actual:** T55, cierre del paso 7: revisión completa, prueba en la tablet y actualización del servidor (ver `NEXT_ACTION.md`).
- **Rama de trabajo:** `desarrollo`. Repositorio privado `janogar/voley-coach` conectado como `origin` (subido hasta T45, `c7cc3b9`) y clonado en el servidor (`<carpeta-de-la-app>`).
- **Tests:** 176 del backend y 485 de Vitest en verde en `./mvnw clean verify` y `npm --prefix web run lint` en verde (2026-12-20, T54).

## Hoja de ruta

| Paso | Qué incluye | Estado |
|---|---|---|
| 1 | Base del proyecto, usuarios y login | Terminado el 2026-12-17 |
| 2 | Editor de ejercicios animado y biblioteca | Terminado el 2026-12-18 |
| 3 | Equipos, jugadoras, entrenamientos y calendario | Terminado el 2026-12-19 |
| 4 | Modo cancha y uso sin conexión | Terminado el 2026-12-19 |
| 5 | Registro: qué se hizo, asistencia y notas | Terminado el 2026-12-19 |
| 6 | Publicación en el servidor | Terminado el 2026-12-20 |
| 7 | Aspecto nuevo, con los ejercicios en miniatura | En curso |

## Paso 7: tareas

Aprobadas el 2026-12-20, con las decisiones 67 a 71.

- [x] **T49.** Base visual: colores, tipografía e íconos en el menú, los botones y las tarjetas, en claro y en oscuro (decisiones 67, 69 y 70). La tipografía y los íconos van incluidos en la app, para que se vean sin conexión. Hecho: paleta verde azulado claro/oscuro automático, `Plus Jakarta Sans` local precacheada en `.woff2` e íconos `lucide-react` aplicados en menú, botones y tarjetas sin tocar `Cancha.tsx`.
- [x] **T50.** Menú abajo, con íconos, en pantallas de menos de 1200 px de ancho (decisión 71). Hecho: `Marco` usa `useMediaQuery('(min-width: 1200px)')` para mostrar barra inferior fija con íconos (`AppShell.Footer` + `Marco.css`) por debajo de 1200 px y barra lateral desde 1200 px, sin hamburguesa y reservando el espacio inferior (`data-offset-footer`).
- [x] **T51.** Miniatura en la API: cada ejercicio guarda una versión reducida de su dibujo, calculada al guardar, y la lista la devuelve. Una migración completa los que ya existen (decisión 68). Hecho: migración `V8__miniatura_ejercicio.sql` con backfill, cálculo en `ControlDibujo` y persistencia/copia en `EjercicioService`, exposición en `GET /api/ejercicios` vía `EjercicioResumenResponse` y `EjercicioRepository`, y tests unitarios, de API y de migración.
- [x] **T52.** Miniaturas en la biblioteca y en la ventana para agregar un ejercicio (decisiones 67 y 68). Hecho: `miniatura?: unknown` en `EjercicioResumen`, componente SVG reutilizable `MiniaturaCancha` (colores decisión 69, posiciones iniciales y flechas del primer movimiento), integrado en `Biblioteca` y `ElegirEjercicio`, y tests nuevos/actualizados.
- [x] **T53.** Miniatura en cada bloque con ejercicio del armado del entrenamiento (decisiones 67 y 68). Hecho: `miniatura?: unknown` en `BloqueArmado` (sin enviar en `PUT`, limpiada al fusionar/actualizar desde biblioteca), `MiniaturaCancha` en bloques `EJERCICIO` de `Entrenamiento.tsx` (cargados, recién agregados antes del guardado y en modo solo lectura; bloques `LIBRE` sin miniatura), y tests en `armado.test.ts` y `Entrenamiento.test.tsx`.
- [x] **T54.** Inicio: el próximo entrenamiento arriba, con sus ejercicios dibujados (decisiones 67 y 68). Hecho: `ProximoEntrenamiento.tsx` carga en paralelo `GET /api/entrenamientos/{id}` para los entrenamientos del próximo día y muestra las `MiniaturaCancha` (con título) de los bloques `EJERCICIO` omitiendo `LIBRE` y degradando sin error si faltan o falla el detalle; `Inicio.tsx` pasa a `Container size="lg"` y destaca el próximo entrenamiento arriba; tests actualizados/agregados en `ProximoEntrenamiento.test.tsx` e `Inicio.test.tsx`.
- [ ] **T55.** Cierre del paso 7: revisión completa, prueba en la tablet y actualización del servidor. Pide permiso para entrar al servidor.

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
- En `web/src/sesion/ProveedorSesion.tsx`, el aviso `"Listo para usar sin internet"` depende solo de la copia local de entrenamientos y se muestra aunque falle el registro del service worker (`sw.js`).
- En navegadores integrados sobre la app publicada, el registro de `sw.js` falló en el de Claude (`"An unknown error occurred when fetching the script"`) y no pudo inspeccionarse en el de Antigravity; queda pendiente comprobar una apertura real sin red de la PWA instalada en la tablet.
- Al entrar a `/` justo tras iniciar sesión en la app publicada, el primer `GET /api/entrenamientos?desde=...&hasta=...` llegó a cancelarse (`status: 0`) en la transición inicial, sin afectar el resto.
- `web/index.html` no incluye `viewport-fit=cover` en `<meta name="viewport">`, necesario en iOS PWA instalada para que `env(safe-area-inset-bottom)` sea distinto de `0px`.
- `web/src/main.tsx` configura `backgroundColor: 'var(--vc-superficie)'` en `AppShell.styles` para `header` y `navbar`, pero no para `footer` (resuelto localmente en `Marco.tsx`).

### Se dejan así

Revisados en T5; el usuario decidió no cambiarlos.

- Si un token se reemplazó hace menos de 60 segundos, cerrar la sesión con el nuevo no anula el viejo hasta que pasa ese minuto (margen de la decisión 19).
- Safari no guarda la cookie `voley_refresh`, que es `Secure`, en `http://localhost`: ahí recargar lleva al login. Comprobado en Safari 27.2 con una cookie de los mismos atributos. Solo afecta al desarrollo; la app publicada va por HTTPS.

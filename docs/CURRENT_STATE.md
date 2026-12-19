# Estado actual

En qué punto está el proyecto. Se actualiza al cerrar cada tarea, en el mismo commit.

**Última actualización:** 2026-12-19, se cerró T39 (últimos realizados en el inicio). Siguiente: T40.

## Resumen

- **Paso actual:** 5 (registro: qué se hizo, asistencia y notas).
- **Tarea actual:** T40, cierre del paso 5: revisión y prueba a mano, también sin internet (ver `NEXT_ACTION.md`).
- **Rama de trabajo:** `desarrollo`. Repositorio privado `janogar/voley-coach` conectado como `origin`; todavía no se subió nada.
- **Tests:** 163 del backend y 463 de Vitest en verde (en `./mvnw clean verify`), y `npm run lint` sin errores (2026-12-19, T39).

## Hoja de ruta

| Paso | Qué incluye | Estado |
|---|---|---|
| 1 | Base del proyecto, usuarios y login | Terminado el 2026-12-17 |
| 2 | Editor de ejercicios animado y biblioteca | Terminado el 2026-12-18 |
| 3 | Equipos, jugadoras, entrenamientos y calendario | Terminado el 2026-12-19 |
| 4 | Modo cancha y uso sin conexión | Terminado el 2026-12-19 |
| 5 | Registro: qué se hizo, asistencia y notas | En curso |
| 6 | Publicación en el servidor y copias de seguridad | Pendiente |

## Paso 5: tareas

Aprobadas por el usuario el 2026-12-19, con las decisiones 53 a 60. Las del paso 6 se definen al empezarlo. Las de los pasos 1 a 4 están en `HISTORIAL.md`.

- [x] **T32.** Definir las tareas del paso 5. Hecho: decisiones 53 a 60 y lista de tareas del paso 5 (T32 a T40) aprobadas el 2026-12-19.
- [x] **T33.** Registro en la API: estado "realizado", bloques, asistencia, notas, número de versión propio y bloqueo del plan. Hecho: migración `V7__registro.sql`, `GET`/`PUT /api/entrenamientos/{id}/registro` con versión propia y 409, bloqueo del plan en `REALIZADO`, 409 al borrar jugadoras con asistencia o notas, y 13 tests nuevos de API.
- [x] **T34.** Pantalla de registro con conexión: bloques, nota general, marcar como realizado y volver a planificado. Se abre desde el armado y el calendario, que muestran el estado "realizado"; el armado queda de solo lectura. Hecho: tipos de registro y `REALIZADO` en `web/src/entrenamientos/tipos.ts`, ruta `/entrenamientos/:id/registro` y pantalla `Registro.tsx` con guardado automático secuencial, 409 con recarga y solo lectura en `CANCELADO`, estado `Realizado` y acceso al registro en `Calendario.tsx` y `Entrenamiento.tsx` (con plan de solo lectura), y 19 tests nuevos de Vitest.
- [x] **T35.** Asistencia y notas por jugadora en la pantalla de registro. Hecho: sección de asistencia y notas individuales en `web/src/paginas/Registro.tsx` (jugadoras activas y dadas de baja con datos, `Presente`/`Ausente`/`Tarde` desmarcables, "Todas presentes", nota desplegable hasta 2000 caracteres recortada, guardado automático secuencial, recarga en 409 y solo lectura en `CANCELADO`), y tests nuevos en `web/src/paginas/Registro.test.tsx`.
- [x] **T36.** Registro sin conexión: descarga, cambios guardados en el dispositivo aparte de la copia local y envío al volver la red. Se abre también desde el modo cancha y la lista sin conexión. Hecho: IndexedDB v2 en `web/src/offline/copiaLocal.ts` con almacenes separados `registros` y `registrosPendientes` (planificados `hoy..+14`, realizados de hoy y pendientes de días anteriores, ocultado/borrado por sesión), envío ordenado y descarga conjunta en `sincronizar.ts`, ruta `/entrenamientos/:id/registro` habilitada en `modo-offline` (`RequiereSesion.tsx` y `ProveedorSesion.tsx`), guardado local-first y carga offline en `Registro.tsx`, accesos `Abrir registro` en `ModoCancha.tsx` y `VistaOffline.tsx`, y tests nuevos de Vitest.
- [x] **T37.** Avisos: cambios sin enviar, cierre de sesión con pendientes y choque entre dispositivos. Hecho: badge "Cambios sin enviar" y confirmación de cierre de sesión con pendientes en `Marco.tsx` y `VistaOffline.tsx`, `registrosEnConflicto` en `contexto.ts` y `ProveedorSesion.tsx` con aviso y enlace directo desde `Marco.tsx`, respaldo de `registroBase` en `copiaLocal.ts`, resolución completa ante `409` en `Registro.tsx` (elegir entera la versión de este dispositivo o la ya guardada, sin combinar) y tests nuevos en Vitest.
- [x] **T38.** Tiempos del cronómetro en el registro. Hecho: almacén `tiemposCronometro` en IndexedDB v3 (`web/src/offline/copiaLocal.ts`) por usuario y entrenamiento con ciclo de vida de sesión y marca `aplicados`, conversión `milisegundosAMinutosReales` y guardado al pausar/cambiar/reiniciar/salir en `useCronometroBloques.ts` y `ModoCancha.tsx`, prellenado automático de bloques vacíos sin pisar valores guardados ni editados a mano (online y `modo-offline`) en `Registro.tsx`, y tests nuevos de Vitest.
- [x] **T39.** Últimos realizados en el inicio. Hecho: componente `web/src/entrenamientos/UltimosRealizados.tsx` (últimos 5 en estado `REALIZADO` de los últimos 365 días, orden descendente con enlace directo a `/entrenamientos/:id/registro`, estado vacío, reintento y `trasGuardar`), integrado en `web/src/Inicio.tsx`, y tests nuevos en `UltimosRealizados.test.tsx` e `Inicio.test.tsx`.
- [ ] **T40.** Cierre del paso 5: revisión y prueba a mano, también sin internet.

No hacen falta librerías nuevas.

**Queda para después:** historial y porcentaje de asistencia por jugadora, aviso de entrenamientos pasados sin registrar y minutos de llegada tarde (sin paso asignado); publicación en el servidor y copias de seguridad (paso 6).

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
- Al correr `./mvnw clean verify`, algunos tests de Vitest (`Inicio.test.tsx`, `Calendario.test.tsx`) pueden fallar de forma intermitente por el timeout por defecto de 5000 ms bajo carga en paralelo, aunque pasan corriendo `npm test` directo.
- En modo sin conexión, al abrir `/entrenamientos/:id/registro`, `Marco` sigue mostrando los enlaces de navegación online (que al tocarlos redirigen a `/` por `RequiereSesion`).

### Se dejan así

Revisados en T5; el usuario decidió no cambiarlos.

- Si un token se reemplazó hace menos de 60 segundos, cerrar la sesión con el nuevo no anula el viejo hasta que pasa ese minuto (margen de la decisión 19).
- Safari no guarda la cookie `voley_refresh`, que es `Secure`, en `http://localhost`: ahí recargar lleva al login. Comprobado en Safari 27.2 con una cookie de los mismos atributos. Solo afecta al desarrollo; la app publicada va por HTTPS.

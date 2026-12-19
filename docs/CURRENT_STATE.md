# Estado actual

En qué punto está el proyecto. Se actualiza al cerrar cada tarea, en el mismo commit.

**Última actualización:** 2026-12-19, se cerró T22 (próximo entrenamiento y accesos rápidos en el inicio). Siguiente: T23.

## Resumen

- **Paso actual:** 3 (equipos, jugadoras, entrenamientos y calendario).
- **Tarea actual:** T23, cierre del paso 3: revisión y prueba a mano (ver `NEXT_ACTION.md`).
- **Rama de trabajo:** `desarrollo`. Repositorio privado `janogar/voley-coach` conectado como `origin`; todavía no se subió nada.
- **Tests:** 148 del backend y 305 de Vitest en verde con `./mvnw clean verify`, y `npm run lint` sin errores (2026-12-19, después de T22).

## Hoja de ruta

| Paso | Qué incluye | Estado |
|---|---|---|
| 1 | Base del proyecto, usuarios y login | Terminado el 2026-12-17 |
| 2 | Editor de ejercicios animado y biblioteca | Terminado el 2026-12-18 |
| 3 | Equipos, jugadoras, entrenamientos y calendario | En curso |
| 4 | Modo cancha y uso sin conexión | Pendiente |
| 5 | Registro: qué se hizo, asistencia y notas | Pendiente |
| 6 | Publicación en el servidor y copias de seguridad | Pendiente |

## Paso 3: tareas

Aprobadas por el usuario el 2026-12-18, con las decisiones 37 a 44. Las de los pasos 4 a 6 se definen al empezar cada paso. Las de los pasos 1 y 2 están en `HISTORIAL.md`.

- [x] **T15.** Definir las tareas del paso 3. Hecho: 2026-12-18.
- [x] **T16.** Equipos y jugadoras en la API: tablas, endpoints para crear, listar, ver, modificar, archivar o dar de baja y borrar, y cada equipo solo para su dueño. Hecho: 2026-12-18.
- [x] **T17.** Equipos en la web: ítem en el menú, lista de equipos y plantel. Hecho: 2026-12-18.
- [x] **T18.** Entrenamientos en la API: datos, bloques ordenados con copia del ejercicio, control de versión, duplicar, cancelar y borrar. Desde acá, un equipo con entrenamientos no se puede borrar (decisión 37). Hecho: 2026-12-18.
- [x] **T19.** Calendario en la web: semana y mes, filtro por equipo; crear, duplicar, cancelar y borrar entrenamientos. Hecho: 2026-12-19.
- [x] **T20.** Armado del entrenamiento: agregar bloques desde la biblioteca o libres, ordenarlos, duración, tiempo total, materiales y guardado automático. Hecho: 2026-12-19.
- [x] **T21.** Nombres reales en los bloques (API y web) y ver la animación del bloque con esos nombres. Desde acá, una jugadora asignada en un bloque no se puede borrar (decisión 37). Hecho: 2026-12-19.
- [x] **T22.** Inicio: próximo entrenamiento y accesos rápidos. Hecho: 2026-12-19.
- [ ] **T23.** Cierre del paso 3: revisión y prueba a mano.

**Queda para después:** modo cancha (paso 4); estado "realizado", tiempos reales, asistencia, notas y "últimos realizados" en el inicio (paso 5); entrenamientos que se repiten solos y plantillas (sin paso asignado).

## Problemas conocidos

### Paso 4 (uso sin conexión)

- Si "Cerrar sesión" falla por falta de red, la web va al login sin avisar, pero la cookie sigue viva: al recargar con red, la sesión vuelve.
- Los pedidos de la web no tienen tiempo límite: con mala señal, la pantalla puede quedar cargando.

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
- La API permite crear un entrenamiento, o duplicarlo, para un equipo archivado; no está decidido si debe impedirlo.
- En el editor y en el armado del entrenamiento, cerrar o recargar la pestaña antes del guardado automático pierde el último cambio, y si al salir hacia otra pantalla falla el guardado (el que se hace al salir o el que estaba en curso) no hay aviso.
- Al salir del armado hacia el calendario con cambios sin guardar, el guardado y la lista se piden casi a la vez: el calendario puede mostrar el dato anterior hasta recargar.
- Si un puesto se repite en el dibujo, el selector de nombres dice "Punta 1" y "Punta 2", pero en la cancha los dos círculos muestran solo "P": hasta asignar un nombre no se ve cuál es cuál.
- jsdom no trae `ResizeObserver`, que usa el `SegmentedControl` de Mantine: `Calendario.test.tsx` lo reemplaza por su cuenta; si otro test lo necesita, conviene pasarlo a `web/src/test/setup.ts`.

### Se dejan así

Revisados en T5; el usuario decidió no cambiarlos.

- Si un token se reemplazó hace menos de 60 segundos, cerrar la sesión con el nuevo no anula el viejo hasta que pasa ese minuto (margen de la decisión 19).
- Safari no guarda la cookie `voley_refresh`, que es `Secure`, en `http://localhost`: ahí recargar lleva al login. Comprobado en Safari 27.2 con una cookie de los mismos atributos. Solo afecta al desarrollo; la app publicada va por HTTPS.

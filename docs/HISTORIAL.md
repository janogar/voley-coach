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

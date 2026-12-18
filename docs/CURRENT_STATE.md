# Estado actual

En qué punto está el proyecto. Se actualiza al cerrar cada tarea, en el mismo commit.

**Última actualización:** 2026-12-18, se cerró T13 con herramientas de edición (deshacer/rehacer, duplicar, rotar, grilla y atajos). Siguiente: T14.

## Resumen

- **Paso actual:** 2 (editor de ejercicios y biblioteca).
- **Tarea actual:** T14, cierre del paso 2: revisión y prueba a mano (ver `NEXT_ACTION.md`).
- **Rama de trabajo:** `desarrollo`. Repositorio privado `janogar/voley-coach` conectado como `origin`; todavía no se subió nada.
- **Tests:** 99 del backend y 105 de Vitest en verde con `./mvnw clean verify` (2026-12-18, T13).

## Hoja de ruta

| Paso | Qué incluye | Estado |
|---|---|---|
| 1 | Base del proyecto, usuarios y login | Terminado el 2026-12-17 |
| 2 | Editor de ejercicios animado y biblioteca | En curso |
| 3 | Equipos, jugadoras, entrenamientos y calendario | Pendiente |
| 4 | Modo cancha y uso sin conexión | Pendiente |
| 5 | Registro: qué se hizo, asistencia y notas | Pendiente |
| 6 | Publicación en el servidor y copias de seguridad | Pendiente |

## Paso 2: tareas

Aprobadas por el usuario el 2026-12-17, con las decisiones 28 a 36. Las de los pasos 3 a 6 se definen al empezar cada paso. Las del paso 1 están en `HISTORIAL.md`.

- [x] **T6.** Definir las tareas del paso 2. Hecho: 2026-12-17.
- [x] **T7.** Ejercicios en la API: tabla, endpoints para crear, listar, ver, modificar, duplicar y borrar, y cada ejercicio solo para su dueño. Hecho: 2026-12-17.
- [x] **T8.** Biblioteca en la web: menú de la app, lista con búsqueda y filtros por objetivo, nivel, cantidad de jugadoras y material; crear, editar los datos, duplicar y borrar. Hecho: 2026-12-17.
- [x] **T9.** Editor base: Konva, cancha entera con zona libre, paleta de jugadoras y pelotas, arrastrar y borrar, un solo paso y guardado automático. Hecho: 2026-12-17.
- [x] **T10.** Materiales: carritos, conos, aros en el piso, aros de básquet y varillas en la red (se enganchan y se reparten a distancias iguales). Hecho: 2026-12-17.
- [x] **T11.** Marcas: tapes (líneas y zonas), flechas, zonas de color y texto, con controles de tamaño. Hecho: 2026-12-18.
- [x] **T12.** Pasos y animación: agregar (copia el anterior), ordenar y borrar pasos, duración, recorridos rectos o curvos por tipo, reproducir, pausar, paso a paso, repetir y velocidad. Hecho: 2026-12-18.
- [x] **T13.** Herramientas de edición: deshacer y rehacer, duplicar, rotar, alinear a la grilla y atajos de teclado. Hecho: 2026-12-18.
- [ ] **T14.** Cierre del paso 2: revisión y prueba a mano.

**Queda para después:** miniaturas en la biblioteca, plantillas de rotaciones, exportar a PDF, compartir ejercicios entre coaches, nombres reales en los bloques (paso 3), dibujo a mano alzada y uso sin conexión (paso 4).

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

### Se dejan así

Revisados en T5; el usuario decidió no cambiarlos.

- Si un token se reemplazó hace menos de 60 segundos, cerrar la sesión con el nuevo no anula el viejo hasta que pasa ese minuto (margen de la decisión 19).
- Safari no guarda la cookie `voley_refresh`, que es `Secure`, en `http://localhost`: ahí recargar lleva al login. Comprobado en Safari 27.2 con una cookie de los mismos atributos. Solo afecta al desarrollo; la app publicada va por HTTPS.

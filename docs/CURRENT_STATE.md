# Estado actual

En qué punto está el proyecto. Se actualiza al cerrar cada tarea, en el mismo commit.

**Última actualización:** 2026-12-17, se cerró T5 y con ella el paso 1. Siguiente: T6.

## Resumen

- **Paso actual:** 2 (editor de ejercicios y biblioteca).
- **Tarea actual:** T6, definir las tareas del paso 2 (ver `NEXT_ACTION.md`).
- **Rama de trabajo:** `desarrollo`. Repositorio privado `janogar/voley-coach` conectado como `origin`; todavía no se subió nada.
- **Tests:** 79 del backend y 36 de Vitest en verde con `./mvnw clean verify` (2026-12-17).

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

Se definen en T6 (ver `NEXT_ACTION.md`). Las de los pasos 3 a 6 se definen al empezar cada paso. Las del paso 1 están en `HISTORIAL.md`.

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

### Se dejan así

Revisados en T5; el usuario decidió no cambiarlos.

- Si un token se reemplazó hace menos de 60 segundos, cerrar la sesión con el nuevo no anula el viejo hasta que pasa ese minuto (margen de la decisión 19).
- Safari no guarda la cookie `voley_refresh`, que es `Secure`, en `http://localhost`: ahí recargar lleva al login. Comprobado en Safari 27.2 con una cookie de los mismos atributos. Solo afecta al desarrollo; la app publicada va por HTTPS.

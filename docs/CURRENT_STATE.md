# Estado actual

En qué punto está el proyecto. Se actualiza al cerrar cada tarea, en el mismo commit.

**Última actualización:** 2026-12-17, se cerró T3 (contraseñas, bloqueos, auditoría y alta de coaches en la API). Siguiente: T4.

## Resumen

- **Paso actual:** 1 (base y usuarios).
- **Tarea actual:** T4, login, sesión y cambio de contraseña en la web. Acordada el 2026-12-17 (ver `NEXT_ACTION.md`).
- **Rama de trabajo:** `desarrollo`. Repositorio privado `janogar/voley-coach` conectado como `origin`; todavía no se subió nada.
- **Tests:** 74 del backend en verde con `./mvnw clean test` (2026-12-17). Los 3 de Vitest pasaron por última vez en T2; la web no cambió desde entonces.

## Hoja de ruta

| Paso | Qué incluye | Estado |
|---|---|---|
| 1 | Base del proyecto, usuarios y login | En curso |
| 2 | Editor de ejercicios animado y biblioteca | Pendiente |
| 3 | Equipos, jugadoras, entrenamientos y calendario | Pendiente |
| 4 | Modo cancha y uso sin conexión | Pendiente |
| 5 | Registro: qué se hizo, asistencia y notas | Pendiente |
| 6 | Publicación en el servidor y copias de seguridad | Pendiente |

## Paso 1: tareas

- [x] **T1.** Esqueleto del proyecto: backend, base de datos y web que compilan y pasan tests. Hecho: 2026-12-17.
- [x] **T2.** Usuarios y login en la API, adaptados de la app Entrenamiento. Hecho: 2026-12-17.
- [x] **T3.** Contraseñas, bloqueos, auditoría y alta de coaches por el administrador. Hecho: 2026-12-17.
- [ ] **T4.** Login, sesión y cambio de contraseña en la web.
- [ ] **T5.** Cierre del paso 1: revisión y prueba a mano.

Las tareas de los pasos 2 a 6 se definen al empezar cada paso.

## Problemas conocidos

### Sin paso asignado

- `.claude/launch.json` no define `JWT_SECRET`: la app no arranca desde el panel de vista previa si la variable no está en el entorno.
- Si un token se reemplazó hace menos de 60 segundos, cerrar la sesión con el nuevo no anula el viejo hasta que pasa ese minuto.
- `GET /api/usuarios` no dice quién está bloqueado; la pantalla de usuarios, que se hace cuando haya más coaches, lo va a necesitar.
- El cambio de contraseña acepta la misma que ya estaba, también la temporal. Se corrige en T4 (decisión 26).
- `POST /api/yo/password` no limita los intentos con la contraseña actual incorrecta.
- `GET /api/auditoria` devuelve todos los eventos, sin paginar.
- El comentario de `JwtAUsuarioPrincipal` dice que con la contraseña temporal todo da 403, sin la excepción del cambio de contraseña.

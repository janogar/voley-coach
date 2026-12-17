# Estado actual

En qué punto está el proyecto. Se actualiza al cerrar cada tarea, en el mismo commit.

**Última actualización:** 2026-12-17, se cerró T2 (usuarios y login en la API). Siguiente: T3.

## Resumen

- **Paso actual:** 1 (base y usuarios).
- **Tarea actual:** T3, contraseñas, bloqueos, auditoría y alta de coaches. Acordada el 2026-12-17 (ver `NEXT_ACTION.md`).
- **Rama de trabajo:** `desarrollo`. Repositorio privado `janogar/voley-coach` conectado como `origin`; todavía no se subió nada.
- **Tests:** 42 del backend y 3 de Vitest en verde con `./mvnw clean verify` (2026-12-17).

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
- [ ] **T3.** Contraseñas, bloqueos, auditoría y alta de coaches por el administrador.
- [ ] **T4.** Login, sesión y cambio de contraseña en la web.
- [ ] **T5.** Cierre del paso 1: revisión y prueba a mano.

Las tareas de los pasos 2 a 6 se definen al empezar cada paso.

## Problemas conocidos

### Sin paso asignado

- `.claude/launch.json` no define `JWT_SECRET`: la app no arranca desde el panel de vista previa si la variable no está en el entorno.
- Si un token se reemplazó hace menos de 60 segundos, cerrar la sesión con el nuevo no anula el viejo hasta que pasa ese minuto.

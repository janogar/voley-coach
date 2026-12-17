# Historial

Lo terminado que ya no hace falta para trabajar: listas de tareas de pasos cerrados y problemas resueltos. No hace falta leerlo para una tarea; sirve para consultar por qué algo es como es.

## Tareas de pasos terminados

### Paso 1. Base del proyecto, usuarios y login

- [x] **T1.** Esqueleto del proyecto: backend, base de datos y web que compilan y pasan tests. Hecho: 2026-12-17.
- [x] **T2.** Usuarios y login en la API, adaptados de la app Entrenamiento. Hecho: 2026-12-17.
- [x] **T3.** Contraseñas, bloqueos, auditoría y alta de coaches por el administrador. Hecho: 2026-12-17.
- [x] **T4.** Login, sesión y cambio de contraseña en la web. Hecho: 2026-12-17.
- [x] **T5.** Cierre del paso 1: revisión y prueba a mano. Hecho: 2026-12-17.

## Problemas resueltos

- El cambio de contraseña aceptaba la misma que ya estaba, también la temporal. Resuelto en T4 (decisión 26), 2026-12-17.
- Una sesión podía sobrevivir a un reseteo o cambio de contraseña si un dispositivo renovaba, o entraba con la contraseña vieja, en ese mismo momento. Renovar y entrar ahora toman primero el bloqueo de la fila del usuario, y el login vuelve a comprobar la contraseña antes de abrir la sesión. Resuelto en T5, 2026-12-17.
- Los datos inválidos daban "Invalid request content." y la web lo mostraba. Resuelto en T5, 2026-12-17.
- El botón de mostrar la contraseña tenía el nombre en inglés para los lectores de pantalla. Resuelto en T5, 2026-12-17.
- `.claude/launch.json` no definía `JWT_SECRET` y la app no arrancaba desde el panel. Resuelto en T5 con un valor solo para desarrollo, 2026-12-17.
- El comentario de `JwtAUsuarioPrincipal` no mencionaba la excepción del cambio de contraseña. Resuelto en T5, 2026-12-17.

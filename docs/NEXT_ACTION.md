# Próxima acción

La próxima sesión empieza acá.

## T41. Definir las tareas del paso 6

Primera tarea del paso 6 (publicación en el servidor y copias de seguridad). El paso 5 está terminado. Esta tarea no escribe código: divide el paso 6 en tareas y deja lista la primera.

### Qué hacer

- Leer en `docs/diseno.md` las secciones 5 (arquitectura y despliegue), 9 (etapas) y 10 (por confirmar: memoria y disco libres del servidor), las decisiones 2, 3, 15, 16, 17, 20 y 52 en `docs/DECISIONS.md`, y los problemas conocidos en `docs/CURRENT_STATE.md` (en especial "Paso 6 (antes de publicar)").
- **Proponer al usuario y acordar:**
  - la lista de tareas del paso 6, en orden, cada una de un commit que compila y pasa los tests (decisión 2);
  - qué entra en el paso 6 (cierre de los dos problemas conocidos antes de publicar, despliegue con Docker Compose, publicación en Tailscale Funnel en otro puerto, copias de seguridad diarias de PostgreSQL y verificación en el servidor) y qué se deja para después;
  - las dudas operativas y de despliegue (recursos libres en el servidor, puerto de Tailscale Funnel, ubicación y retención de copias de seguridad, borrado periódico de refresh tokens vencidos/revocados y límite de intentos en cambio de contraseña), con opciones y una recomendada.
- Escribir la lista acordada en `docs/CURRENT_STATE.md` ("Paso 6: tareas") y la primera tarea en este archivo, con el mismo formato.

### Archivos

- Solo documentos: `CURRENT_STATE.md`, `NEXT_ACTION.md` y, si el usuario aprueba una decisión nueva, `DECISIONS.md`. Si cambia el diseño, también `diseno.md`.

### Terminado cuando

- El usuario aprobó la lista de tareas del paso 6 y está en `CURRENT_STATE.md`.
- Este archivo describe la primera de esas tareas, con su criterio de terminado.

### Fuera de alcance

- Escribir código, tocar el servidor o agregar dependencias.
- Pantallas de usuarios y de auditoría.
- Funcionalidades pospuestas de pasos anteriores (historial de asistencia, plantillas, PDF, etc.).

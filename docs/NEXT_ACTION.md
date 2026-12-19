# Próxima acción

La próxima sesión empieza acá.

## T40. Cierre del paso 5: revisión y prueba a mano, también sin internet

Novena y última tarea del paso 5. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 5: tareas"). Verifica de punta a punta el paso 5 (decisiones 53 a 60) con prueba a mano online y sin conexión, corrige detalles menores si aparecen y cierra el paso 5 en la hoja de ruta.

### Qué hacer

- Leer las decisiones 2, 3 y 53 a 60.
- Verificar los flujos del paso 5 con la app levantada (online y sin internet):
  - Registro de bloques (hecho, minutos reales, prellenado desde el cronómetro del modo cancha sin pisar valores guardados ni editados a mano), nota general, "Marcar como realizado" y "Volver a planificado" con bloqueo del plan en el armado.
  - Asistencia (`Presente`, `Ausente`, `Tarde`, "Todas presentes") y notas por jugadora (activas y dadas de baja con datos); 409 al intentar borrar una jugadora con datos en un registro.
  - Uso sin conexión: descarga automática de planificados (`hoy..+14`), realizados de hoy y entrenamientos con pendientes de días anteriores; apertura del registro desde el modo cancha y la lista sin conexión; guardado local-first con aviso "Cambios sin enviar", envío automático al volver la red, confirmación al cerrar sesión con pendientes y resolución completa de conflicto `409` entre dispositivos (sin combinar versiones).
  - Sección "Últimos realizados" en el inicio (últimos 5, orden descendente, apertura directa del registro).
- Si aparece algún fallo menor en la prueba a mano, corregirlo con su test; si es algo grande, anotarlo para después.
- Al cerrar la tarea, marcar el paso 5 como terminado en `CURRENT_STATE.md` y mover la lista de tareas del paso 5 a `docs/HISTORIAL.md`.

### Archivos

- Los que toque cualquier corrección menor surgida de la prueba a mano (si hace falta alguno, confirmar alcance).
- `docs/CURRENT_STATE.md`, `docs/HISTORIAL.md`, `docs/PROJECT_MAP.md` y `docs/NEXT_ACTION.md` (al cerrar).

### Terminado cuando

- El usuario probó a mano los flujos del paso 5 (con conexión y sin conexión) y dio el visto bueno.
- La suite completa (`./mvnw clean verify`) y `npm run lint` pasan sin errores.
- El paso 5 queda cerrado en `CURRENT_STATE.md` y su lista de tareas movida a `docs/HISTORIAL.md`.

### Fuera de alcance

- Definir o empezar tareas del paso 6 (publicación en el servidor y copias de seguridad).
- Historial/porcentaje de asistencia por jugadora, aviso de entrenamientos pasados sin registrar o minutos de llegada tarde.

### Verificación pendiente

- Chequeo menor en tablet física cuando el usuario la tenga a mano: sensación táctil del dibujo libre con dedo/lápiz, pantalla completa (Android) y Wake Lock prolongado (T31 se validó en celular por Tailscale HTTPS y en navegador con el servidor apagado).

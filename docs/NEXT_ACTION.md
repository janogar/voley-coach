# Próxima acción

La próxima sesión empieza acá.

## T32. Definir las tareas del paso 5

Primera tarea del paso 5 (registro: qué se hizo, asistencia y notas). El paso 4 está terminado. Esta tarea no escribe código: divide el paso 5 en tareas y deja lista la primera.

### Qué hacer

- Leer en `docs/diseno.md` las secciones 3 (pantallas 1 y 7: últimos realizados en inicio y cierre del entrenamiento), 6 (modelo de datos), 7 (funcionamiento sin conexión: cambios pendientes y conflictos entre dispositivos) y 8 (datos de las jugadoras), las decisiones 2, 6, 7, 37, 41, 49, 50 y 51 en `docs/DECISIONS.md`, y los problemas conocidos en `docs/CURRENT_STATE.md`.
- **Proponer al usuario y acordar:**
  - la lista de tareas del paso 5, en orden, cada una de un commit que compila y pasa los tests (decisión 2);
  - qué entra en el paso 5 y qué se deja para después;
  - las dudas de diseño del cierre/registro del entrenamiento: estado "realizado", qué se registra por bloque (hecho/no hecho, tiempo real manual o desde el cronómetro), asistencia y notas generales/por jugadora, sección "últimos realizados" en Inicio, envío de cambios pendientes al volver la conexión y aviso cuando dos dispositivos modificaron el mismo registro, con opciones y una recomendada.
- Escribir la lista acordada en `docs/CURRENT_STATE.md` ("Paso 5: tareas") y la primera tarea en este archivo, con el mismo formato.

### Archivos

- Solo documentos: `CURRENT_STATE.md`, `NEXT_ACTION.md` y, si el usuario aprueba una decisión nueva, `DECISIONS.md`. Si cambia el diseño, también `diseno.md`.

### Terminado cuando

- El usuario aprobó la lista de tareas del paso 5 y está en `CURRENT_STATE.md`.
- Este archivo describe la primera de esas tareas, con su criterio de terminado.

### Fuera de alcance

- Escribir código o agregar dependencias.
- Publicación en el servidor y copias de seguridad (paso 6).
- Pantallas de usuarios y de auditoría.

### Verificación pendiente

- Chequeo menor en tablet física cuando el usuario la tenga a mano: sensación táctil del dibujo libre con dedo/lápiz, pantalla completa (Android) y Wake Lock prolongado (T31 se validó en celular por Tailscale HTTPS y en navegador con el servidor apagado).

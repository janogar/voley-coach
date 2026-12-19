# Próxima acción

La próxima sesión empieza acá.

## T24. Definir las tareas del paso 4

Primera tarea del paso 4 (modo cancha y uso sin conexión). El paso 3 está terminado. Esta tarea no escribe código: divide el paso 4 en tareas y deja lista la primera.

### Qué hacer

- Leer en `docs/diseno.md` las secciones 3 (pantalla 6, modo cancha), 5 (arquitectura), 7 (funcionamiento sin conexión) y 8 (datos de las jugadoras), las decisiones 2, 6, 7, 36 y 41 en `docs/DECISIONS.md`, y los problemas conocidos del paso 4 en `docs/CURRENT_STATE.md`.
- **Proponer al usuario y acordar:**
  - la lista de tareas del paso 4, en orden, cada una de un commit que compila y pasa los tests (decisión 2);
  - qué entra en el paso 4 y qué se deja para después;
  - las dudas que aparezcan en el diseño del modo cancha (pantalla completa, cronómetro, anterior y siguiente, dibujo a mano alzada) y del uso sin conexión (qué se descarga y cuándo, cómo se entra sin red, qué pasa con los datos al cerrar sesión), con opciones y una recomendada;
  - cómo probar en una tablet, porque hoy la app responde solo en la computadora y sin HTTPS no guarda la sesión en otro dispositivo.
- Escribir la lista acordada en `docs/CURRENT_STATE.md` ("Paso 4: tareas") y la primera tarea en este archivo, con el mismo formato.

### Archivos

- Solo documentos: `CURRENT_STATE.md`, `NEXT_ACTION.md` y, si el usuario aprueba una decisión nueva, `DECISIONS.md`. Si cambia el diseño, también `diseno.md`.

### Terminado cuando

- El usuario aprobó la lista de tareas del paso 4 y está en `CURRENT_STATE.md`.
- Este archivo describe la primera de esas tareas, con su criterio de terminado.

### Fuera de alcance

- Escribir código o agregar dependencias.
- Cierre y registro del entrenamiento (paso 5) y publicación en el servidor (paso 6).
- Pantallas de usuarios y de auditoría.

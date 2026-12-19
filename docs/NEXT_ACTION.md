# Próxima acción

La próxima sesión empieza acá.

## T23. Cierre del paso 3: revisión y prueba a mano

Novena y última tarea del paso 3. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 3: tareas"). Consiste en levantar la aplicación completa con PostgreSQL, revisar y probar a mano en el navegador todo lo hecho en el paso 3, y corregir detalles chicos si aparecen. Hasta ahora T20, T21 y T22 solo se comprobaron con tests.

### Qué hacer

- Leer las decisiones 37 a 44, en `diseno.md` la sección 3 (pantallas 1, 2, 5 y 8) y en `PROJECT_MAP.md` "Cómo correr la app".
- Levantar PostgreSQL (`docker compose up -d`) y la aplicación, y probar a mano en Chromium (en Safari no se guarda la sesión en `http://localhost`) el flujo completo, con datos de prueba:
  - **Equipos y plantel:** crear, editar, archivar y desarchivar un equipo; agregar, editar, dar de baja y de alta jugadoras. Borrar con confirmación, y ver el aviso al borrar un equipo con entrenamientos o una jugadora asignada.
  - **Calendario:** semana y mes, pasar de fecha, filtro por equipo; crear, duplicar (al mismo equipo y a otro), cancelar, reactivar y borrar.
  - **Armado:** fecha, hora y objetivo; bloques de la biblioteca y libres; ordenar, editar, quitar y "Actualizar desde la biblioteca"; tiempo total y materiales; guardado automático, y el aviso 409 con el entrenamiento abierto en dos pestañas.
  - **Nombres y animación:** asignar jugadoras, ver que nadie se repite en un bloque, y ver en la cancha cómo quedan los nombres debajo de los círculos, quietos y en la animación. Los tests reemplazan ese dibujo, así que esto solo se ve a mano.
  - **Inicio:** el próximo entrenamiento, varios el mismo día, uno cancelado, sin ninguno, y los accesos rápidos.
  - **Tamaños de pantalla:** el menú, el calendario, el armado y el inicio en ancho de computadora y de tablet.
- Corregir los bugs o ajustes chicos que aparezcan, con tests si hace falta. Lo que sea más grande, o una mejora, se anota y se consulta con el usuario.
- Mirar los puntos de "Sin paso asignado" de `CURRENT_STATE.md` que son del paso 3 y consultar con el usuario si alguno se corrige ahora.
- Correr `./mvnw clean verify` y `npm run lint` al terminar.

### Archivos

- Los que necesiten ajustes chicos durante la revisión y la prueba a mano, sin ampliar el alcance.

### Terminado cuando

- El flujo completo de equipos, calendario, armado, nombres e inicio está probado a mano en el navegador, con PostgreSQL y sin errores inesperados en la consola ni en la red.
- Lo que apareció está corregido o anotado en `CURRENT_STATE.md`.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Funcionalidades de los pasos 4 a 6 (modo cancha, uso sin conexión, registro, publicación) y definir sus tareas.
- Mejoras de producto que no sean bugs o ajustes chicos.

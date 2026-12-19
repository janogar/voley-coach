# Próxima acción

La próxima sesión empieza acá.

## T31. Cierre del paso 4: revisión y prueba a mano en la tablet, también en modo avión

Octava y última tarea del paso 4. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 4: tareas"). Revisa en conjunto el paso 4 y guía la prueba a mano en la tablet con red y en modo avión.

### Qué hacer

- Leer las decisiones 45 a 52 y la guía "Probar en la tablet" de `docs/PROJECT_MAP.md`.
- Revisar en conjunto lo hecho en el paso 4 (T25 a T30): modo cancha, cronómetro, pantalla completa y pantalla siempre encendida, dibujo a mano alzada, PWA instalable, descarga automática de los próximos 14 días, aviso "Listo para usar sin internet", entrada sin red, lista descargada, modo cancha offline y cierre de sesión sin red.
- Guiar y acompañar al usuario en la prueba a mano en la tablet (con red y en modo avión): instalar la app en la pantalla de inicio, verificar la descarga y el aviso "Listo para usar sin internet", activar modo avión, abrir la app instalada sin contraseña, abrir un entrenamiento en modo cancha y probar animación con nombres, cronómetro, pantalla completa, pantalla siempre encendida y dibujo a mano con dedo/lápiz; probar cierre de sesión sin red y recuperación al volver la conexión.
- Corregir cualquier fallo concreto detectado en la revisión o prueba a mano, con sus tests correspondientes, y verificar `./mvnw clean verify` y `npm run lint`.
- Al cerrar T31, cerrar el paso 4 en `docs/CURRENT_STATE.md` (mover su lista de tareas a `docs/HISTORIAL.md`) y pasar a definir las tareas del paso 5.

### Archivos

- `docs/PROJECT_MAP.md` (sección "Probar en la tablet"), `docs/CURRENT_STATE.md`, `docs/HISTORIAL.md` (al cerrar).
- Los archivos de `web/src/` o backend que necesiten ajuste si aparece algún fallo en la revisión o prueba a mano.

### Terminado cuando

- La prueba a mano en la tablet (con red y en modo avión) está validada por el usuario: instalación, apertura sin red sin contraseña, modo cancha completo desde la copia local y cierre de sesión sin red.
- Cualquier fallo detectado quedó corregido (o acordado como problema conocido con el usuario).
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Registro de asistencia, notas y tiempos reales sin red y envío de cambios pendientes (paso 5).
- Publicación en el servidor (paso 6).
- Crear o editar ejercicios, equipos o planes sin conexión.

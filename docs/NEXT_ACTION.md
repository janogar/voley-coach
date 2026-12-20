# Próxima acción

La próxima sesión empieza acá.

## T55. Cierre del paso 7: revisión completa, prueba en la tablet y actualización del servidor

Séptima y última tarea del paso 7 (aspecto nuevo, con los ejercicios en miniatura; decisiones 67 a 71). Verificar el conjunto completo en navegador/tablet, confirmar con el usuario cualquier ajuste final y, con permiso explícito del usuario antes de entrar al servidor, actualizar la instancia publicada.

### Qué hacer

- Pedir permiso explícito al usuario antes de entrar por `ssh` al servidor o desplegar.
- Correr verificación completa local (`npm --prefix web run lint` y `./mvnw clean verify`, requiere Docker) si hubo ajustes o para confirmar el estado final del paso 7.
- Coordinar con el usuario la revisión visual manual en navegador y tablet (paleta claro/oscuro, tipografía `Plus Jakarta Sans` e íconos sin conexión, menú inferior en < 1200 px incluyendo safe area en iOS, miniaturas de cancha en biblioteca, selector, armado e inicio).
- Con permiso del usuario, subir/actualizar el despliegue en el servidor (incluyendo la migración `V8__miniatura_ejercicio.sql` sobre los ejercicios existentes) y verificar que la app publicada responda y funcione correctamente.
- Si el usuario decide retomarlas ahora, realizar la prueba real de PWA instalada en modo avión (`sw.js` + registro sin conexión) y/o el reinicio en vivo del servidor pendientes de T48.

### Archivos

- Según los ajustes menores que puedan surgir en la revisión (en principio, ninguno de código; `docs/*` al cerrar el paso 7).

### Terminado cuando

- Revisión completa y prueba en navegador/tablet confirmadas por el usuario (con cualquier ajuste menor resuelto y en verde con `npm --prefix web run lint` y `./mvnw clean verify`).
- Servidor actualizado (previo permiso del usuario) con el nuevo aspecto y las miniaturas funcionando tras aplicar `V8__miniatura_ejercicio.sql`.

### Fuera de alcance

- Nuevas funcionalidades fuera del paso 7 (despliegue automático, pantallas de usuarios y de auditoría, problemas "Sin paso asignado").
- Hacer push o merge a `main` sin pedido explícito del usuario (decisión 3).

### Verificación pendiente

- De T48 (salteadas por decisión del usuario): prueba real de PWA instalada en modo avión (`sw.js` + registro sin conexión) y reinicio en vivo del servidor.
- De T50/T52/T53/T54: revisión visual manual en navegador/tablet (safe area en iOS del menú inferior y miniaturas de cancha en biblioteca, selector, armado e inicio).

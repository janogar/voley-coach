# Próxima acción

La próxima sesión empieza acá.

## T48. Cierre del paso 6: prueba en la tablet y reinicio del servidor

Octava y última tarea del paso 6 (publicación en el servidor). Comprueba el uso real de la app publicada en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` desde la tablet (instalación PWA, inicio de sesión, modo cancha y registro sin conexión) y verifica la recuperación tras reiniciar el servidor (decisiones 20, 63, 64 y 66).

### Qué hacer

- Antes de conectarse al servidor: pedir permiso explícito al usuario para entrar por SSH.
- Si todavía no se creó el primer usuario `ADMIN` en la base del servidor (en T46 quedó vacía con `ADMIN_EMAIL` y `ADMIN_PASSWORD` sin definir, decisión 66), coordinar con el usuario su alta temporal vía `.env` y reinicio de `app` según `docs/DESPLIEGUE.md`, y vaciar luego las credenciales del `.env`.
- Acompañar al usuario en la prueba real desde la tablet en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>`: instalar la PWA, entrar con usuario y contraseña, crear o abrir un entrenamiento, usar el modo cancha y registrar asistencia/notas sin conexión comprobando la sincronización al recuperar red.
- Con permiso explícito del usuario, reiniciar el servidor y comprobar al volver que PostgreSQL, `voley-coach-prod-app-1` (`/actuator/health` = `UP`), el Funnel de Voley Coach (`<puerto-publico>`) y el Funnel de `app-entrenamiento` (`<puerto-publico-otra-app>`) levantan solos y conservan los datos creados.
- Documentar en `docs/DESPLIEGUE.md` solo si surgiera algún ajuste real durante el reinicio (por ejemplo, política de arranque de Docker o Tailscale).

### Archivos

- Para consultar (y actualizar solo si hace falta): `docs/DESPLIEGUE.md`.

### Terminado cuando

- La PWA queda instalada en la tablet desde `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` y se probaron login, modo cancha y registro sin conexión con sincronización posterior.
- Tras reiniciar el servidor, la app, PostgreSQL (con los datos intactos) y ambos Funnels (`<puerto-publico-otra-app>` y `<puerto-publico>`) vuelven a responder automáticamente sin intervención manual.
- El paso 6 queda listo para cerrarse en `/cierre`.

### Fuera de alcance

- Despliegue automático, pantallas de usuarios y auditoría, dominio propio (decisión 20), copias de seguridad (decisión 65) y los problemas listados en "Sin paso asignado" de `docs/CURRENT_STATE.md`.

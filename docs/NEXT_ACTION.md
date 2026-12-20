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

### Avance

- **Hecho (2026-12-20):** creado el primer `ADMIN` (`<correo-personal>`) en `servidor` (`<carpeta-de-la-app>`) mediante `.env`, vaciadas `ADMIN_EMAIL` y `ADMIN_PASSWORD` de `.env` (`chmod 600`) y recreado `voley-coach-prod-app-1` sin las credenciales temporales en el entorno. Confirmados salud `UP` local (`127.0.0.1:8082`) y pública (`https://<servidor>.<tailnet>.ts.net:<puerto-publico>`), política `unless-stopped` en ambos contenedores, servicios `docker` y `tailscaled` en `enabled`, Funnels `<puerto-publico-otra-app>` y `<puerto-publico>` activos y primer inicio de sesión del usuario con cambio de contraseña completado (`debe_cambiar_password = f`).
- **Falta:** completar la prueba real en la tablet en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` (instalar la PWA, crear o abrir un entrenamiento, usar modo cancha y registrar asistencia/notas sin conexión comprobando la sincronización al recuperar red) y, con permiso explícito del usuario, reiniciar el servidor para verificar que PostgreSQL (con los datos creados intactos), `voley-coach-prod-app-1` (`/actuator/health` = `UP`) y ambos Funnels (`<puerto-publico-otra-app>` y `<puerto-publico>`) vuelven solos.

### Archivos

- Para consultar (y actualizar solo si hace falta): `docs/DESPLIEGUE.md`.

### Terminado cuando

- La PWA queda instalada en la tablet desde `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` y se probaron login, modo cancha y registro sin conexión con sincronización posterior.
- Tras reiniciar el servidor, la app, PostgreSQL (con los datos intactos) y ambos Funnels (`<puerto-publico-otra-app>` y `<puerto-publico>`) vuelven a responder automáticamente sin intervención manual.
- El paso 6 queda listo para cerrarse en `/cierre`.

### Fuera de alcance

- Despliegue automático, pantallas de usuarios y auditoría, dominio propio (decisión 20), copias de seguridad (decisión 65) y los problemas listados en "Sin paso asignado" de `docs/CURRENT_STATE.md`.

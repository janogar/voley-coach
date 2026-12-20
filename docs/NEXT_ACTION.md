# Próxima acción

La próxima sesión empieza acá.

## T47. Publicar con Tailscale Funnel y comprobar el acceso por HTTPS

Séptima tarea del paso 6 (publicación en el servidor). Publica la app que corre en `127.0.0.1:8082` mediante Tailscale Funnel en el puerto `<puerto-publico>` (o `<puerto-de-reserva>` si estuviera ocupado) y comprueba el acceso por HTTPS (decisiones 20 y 64).

### Qué hacer

- Antes de conectarse al servidor: pedir permiso explícito al usuario para entrar por SSH.
- Revisar `tailscale funnel status` en el servidor y confirmar que el puerto `<puerto-publico>` sigue libre (decisión 64; usar `<puerto-de-reserva>` solo si `<puerto-publico>` estuviera ocupado) y que el Funnel existente en `<puerto-publico-otra-app>` (`https://<servidor>.<tailnet>.ts.net` -> `http://127.0.0.1:<puerto-otra-app>`) no se modifique.
- Publicar `http://127.0.0.1:8082` con Tailscale Funnel en el puerto `<puerto-publico>` de forma persistente (`--bg`, decisiones 20 y 64).
- Comprobar el acceso por HTTPS desde fuera del servidor: `https://<servidor>.<tailnet>.ts.net:<puerto-publico>/actuator/health` responde `UP`, la app web carga por HTTPS (SPA y manifiesto PWA) y el Funnel de `app-entrenamiento` en `<puerto-publico-otra-app>` sigue respondiendo igual.
- Actualizar la sección 7 de `docs/DESPLIEGUE.md` con la configuración real de Tailscale Funnel aplicada.

### Archivos

- Para consultar y actualizar la sección 7 (Tailscale Funnel): `docs/DESPLIEGUE.md`.

### Terminado cuando

- Tailscale Funnel publica `http://127.0.0.1:8082` en `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` (o `:<puerto-de-reserva>` si `<puerto-publico>` estuviera ocupado) de forma persistente.
- `/actuator/health` responde `UP` por HTTPS y la pantalla inicial carga correctamente.
- El Funnel de `app-entrenamiento` en `<puerto-publico-otra-app>` sigue intacto y PostgreSQL sigue sin puertos al host.
- `docs/DESPLIEGUE.md` documenta la publicación aplicada con Tailscale Funnel.

### Fuera de alcance

- Prueba en la tablet (instalar PWA, entrar, modo cancha y registro sin conexión) y reinicio del servidor (T48).
- Dominio propio (decisión 20) y copias de seguridad (decisión 65).

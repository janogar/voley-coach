# Próxima acción

La próxima sesión empieza acá.

## T46. Preparar el servidor y primera instalación

Sexta tarea del paso 6 (publicación en el servidor). Mide memoria y disco libres, revisa puertos ocupados y hace la primera instalación en el servidor siguiendo `docs/DESPLIEGUE.md`, todavía sin acceso desde internet (decisiones 63, 65 y 66).

### Qué hacer

- Antes de conectarse al servidor: pedir permiso explícito al usuario para entrar por SSH y confirmar que el usuario ya hizo `git push` del código a GitHub (`origin`, decisión 3). Si falta el push o el permiso, frenar y esperar.
- En el servidor, medir memoria libre (`free -h`), disco libre (`df -h`), verificar Docker, Docker Compose v2, Git, `curl` y `openssl`, y listar puertos ocupados (en especial `8082` para la app y los puertos candidatos de Tailscale Funnel para T47).
- Clonar el repositorio, crear `.env` a partir de `.env.example` con permisos `600`, generar `DB_PASSWORD` y `JWT_SECRET` (`openssl rand -base64 48`), configurar `PUERTO` y el primer `ADMIN` opcional, empezando con la base vacía (decisión 66).
- Levantar el stack con `./scripts/actualizar.sh --sin-pull` (o `./scripts/actualizar.sh`) y comprobar en el servidor que `postgres` y `app` queden saludables, que `http://127.0.0.1:<PUERTO>/actuator/health` responda `UP` y que PostgreSQL no exponga puertos al host.
- Dejar la app escuchando solo en `127.0.0.1` sin abrir todavía acceso desde internet.

### Archivos

- Para consultar, sin cambios previstos: `docs/DESPLIEGUE.md`, `scripts/actualizar.sh`, `docker-compose.prod.yml`, `.env.example`.

### Terminado cuando

- Se midieron y anotaron memoria libre, disco libre y puertos ocupados en el servidor.
- El repo está clonado en el servidor con `.env` propio (`chmod 600`) y base vacía (decisión 66).
- `voley-coach-prod` corre con `postgres` y `app` saludables y `http://127.0.0.1:<PUERTO>/actuator/health` responde `UP`.
- La app escucha solo en `127.0.0.1` (sin acceso desde internet) y PostgreSQL no expone puertos al host.

### Fuera de alcance

- Publicación con Tailscale Funnel (T47).
- Prueba en la tablet y reinicio del servidor (T48).
- Copias de seguridad (decisión 65) y `git push` desde el agente (decisión 3).

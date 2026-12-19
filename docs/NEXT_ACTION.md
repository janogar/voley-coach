# Próxima acción

La próxima sesión empieza acá.

## T44. Imagen y compose del servidor

Cuarta tarea del paso 6 (publicación en el servidor). Crea la imagen Docker de la app y el compose de producción aparte del de desarrollo, probados en la Mac antes de pasar al script de actualización y al servidor.

### Qué hacer

- Aplicar la decisión 63 (Docker Compose con los archivos en el repositorio y los secretos solo en el `.env` del servidor).
- **`Dockerfile` y `.dockerignore`:** construir el backend y la web en etapas de build (`./mvnw` + `web/` ya integrados en el build Maven o en etapas separadas) y dejar una imagen final liviana con el JAR sobre JRE 21, ejecutando sin usuario `root` si es posible y con `healthcheck` contra `/actuator/health`.
- **Compose de producción aparte del de desarrollo** (por ejemplo `docker-compose.prod.yml`, sin tocar `docker-compose.yml`):
  - Servicio `postgres` con imagen `postgres:18` y volumen persistente en `/var/lib/postgresql`, **sin publicar su puerto** al host y con `healthcheck` (`pg_isready`).
  - Servicio `app` dependiendo de `postgres` saludable, conectándose por la red interna del compose (`DB_URL=jdbc:postgresql://postgres:5432/...`), escuchando dentro del contenedor (`DIRECCION=0.0.0.0`) y publicando el puerto **solo en `127.0.0.1`** del servidor (`127.0.0.1:${PUERTO:-8082}:8082`).
  - **Sin valores por defecto inseguros para secretos:** el compose debe fallar al arrancar si faltan `JWT_SECRET` o `DB_PASSWORD` (por ejemplo `${JWT_SECRET:?...}` y `${DB_PASSWORD:?...}`), y `ADMIN_EMAIL` / `ADMIN_PASSWORD` opcionales desde `.env`.
- **Ejemplo de entorno** (`.env.example`, y asegurar que `.env` esté en `.gitignore`): documentar todas las variables necesarias (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `PUERTO`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) sin secretos reales.
- **Prueba en la Mac:** construir la imagen, comprobar que el compose rechaza arrancar sin `JWT_SECRET` o `DB_PASSWORD`, levantar el stack con un `.env` temporal de prueba, verificar `/actuator/health`, el login del primer admin y que Postgres no expone puertos y la app solo escucha en `127.0.0.1`, y luego bajar y limpiar los contenedores/volúmenes de prueba sin dejar `.env` en el repo.

### Archivos

- Nuevos: `Dockerfile`, `.dockerignore`, `docker-compose.prod.yml` (o nombre elegido para el compose de producción) y `.env.example`.
- Revisar (y ajustar solo si hace falta): `.gitignore`, `src/main/resources/application.properties`.
- Para consultar, sin cambios: `docker-compose.yml` y `pom.xml`.

### Terminado cuando

- `docker compose -f docker-compose.prod.yml config` (o `up`) falla claramente si faltan `JWT_SECRET` o `DB_PASSWORD`.
- La imagen construye y levanta junto con `postgres:18` en la Mac; `/actuator/health` responde OK y la web compilada se sirve desde la misma app.
- Postgres no publica ningún puerto al host y la app solo escucha en `127.0.0.1`.
- `.env.example` documenta todas las variables sin secretos reales y `.env` queda ignorado por Git.
- Los tests existentes siguen pasando (`./mvnw clean test` si cambió algo en `src/` o `pom.xml`; si solo se agregaron archivos Docker, verificar que `docker-compose.yml` de desarrollo sigue intacto).

### Fuera de alcance

- Script de actualización y guía de despliegue (T45).
- Acceso al servidor, instalación remota y Tailscale Funnel (T46 a T48).
- Copias de seguridad (descartadas en decisión 65) y despliegue automático.

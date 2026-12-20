# Guía de despliegue

Cómo instalar, configurar, actualizar y operar la app en el servidor usando Docker Compose (decisión 63).

> [!WARNING]
> **Sin copias de seguridad (decisión 65).** No se hacen backups de la base de datos, ni periódicos ni antes de actualizar. Si falla el disco o se elimina el volumen `postgres_data`, se pierde toda la información.

## 1. Requisitos en el servidor

- Docker Engine
- Docker Compose v2 (comando `docker compose`)
- Git
- `curl` y `openssl`
- Un usuario con permisos para ejecutar `docker`

## 2. Clonar el repositorio

```bash
git clone <url-del-repo> voley-coach
cd voley-coach
```

## 3. Configurar `.env`

Los secretos viven solo en el archivo `.env` del servidor (está en `.gitignore` y nunca se sube al repositorio):

```bash
cp .env.example .env
chmod 600 .env
```

Generar valores aleatorios para los secretos obligatorios:

```bash
openssl rand -base64 32   # para DB_PASSWORD
openssl rand -base64 48   # para JWT_SECRET
```

Variables de `.env.example`:

| Variable | Obligatoria | Valor por defecto | Descripción |
|---|---|---|---|
| `DB_NAME` | No | `voley` | Nombre de la base PostgreSQL. |
| `DB_USER` | No | `voley` | Usuario de la base PostgreSQL. |
| `DB_PASSWORD` | Sí | — | Contraseña de la base de datos. |
| `JWT_SECRET` | Sí | — | Secreto HS256 para firmar los access tokens (mínimo 32 bytes). |
| `PUERTO` | No | `8082` | Puerto publicado en `127.0.0.1` del servidor. |
| `ADMIN_EMAIL` | No | — | Email del primer usuario `ADMIN`. |
| `ADMIN_PASSWORD` | No | — | Contraseña temporal del primer `ADMIN` (mínimo 10 caracteres). |

Si no existe ningún usuario `ADMIN` en la base y se definen `ADMIN_EMAIL` y `ADMIN_PASSWORD`, la app lo crea al arrancar con cambio de contraseña obligatorio en el primer inicio de sesión. Una vez creado, ambos valores se pueden vaciar del `.env`.

## 4. Primer arranque

Desde la raíz del repositorio:

```bash
./scripts/actualizar.sh --sin-pull
```

El script verifica `.env`, valida `docker-compose.prod.yml`, compila la imagen (backend y web), levanta PostgreSQL 18 (sin exponer puertos al host) y la app en `127.0.0.1:${PUERTO:-8082}` (Flyway aplica las migraciones automáticamente), y espera a que `/actuator/health` responda `UP`.

## 5. Actualización manual (decisión 63)

La actualización se hace a mano con el script (el despliegue automático queda para después):

```bash
./scripts/actualizar.sh
```

Qué hace:

1. Verifica que exista `.env` y que `docker-compose.prod.yml` sea válido junto con sus variables obligatorias.
2. Trae los últimos cambios del repositorio con `git pull --ff-only` y vuelve a validar `docker-compose.prod.yml`.
3. Reconstruye y levanta el stack con `docker compose --env-file .env -f docker-compose.prod.yml up -d --build`.
4. Espera a que `http://127.0.0.1:${PUERTO:-8082}/actuator/health` responda `UP` (por defecto hasta 120 s, configurable con `ESPERA_SALUD_SEGUNDOS`).

Si la app no levanta a tiempo, el script muestra el estado de los contenedores y los últimos logs de `app`, y devuelve código distinto de `0`.

Para aplicar cambios solo en `.env` o probar en local sin hacer `git pull`:

```bash
./scripts/actualizar.sh --sin-pull
```

## 6. Revisar estado, logs y salud

Ver estado de los servicios:

```bash
docker compose -f docker-compose.prod.yml ps
```

Seguir los logs de la app o de PostgreSQL:

```bash
docker compose -f docker-compose.prod.yml logs -f app
docker compose -f docker-compose.prod.yml logs -f postgres
docker compose -f docker-compose.prod.yml logs --tail=100 app
```

Consultar salud de la app:

```bash
curl -s http://127.0.0.1:8082/actuator/health
```

Detener los servicios sin borrar datos:

```bash
docker compose -f docker-compose.prod.yml down
```

> [!CAUTION]
> No usar `down -v` en producción: eso borra el volumen `postgres_data` y todos los datos de la base (no hay copias de seguridad).

## 7. Publicación con Tailscale Funnel

En `docker-compose.prod.yml`:

- El servicio `app` escucha únicamente en `127.0.0.1:${PUERTO:-8082}` (no queda expuesto directamente a internet).
- El servicio `postgres` no expone ningún puerto al host.

La app usa cookies de sesión `Secure`, por lo que requiere HTTPS para funcionar correctamente desde dispositivos externos.

Configuración aplicada en el servidor (decisiones 20 y 64):

- **URL pública:** `https://<servidor>.<tailnet>.ts.net:<puerto-publico>` → `http://127.0.0.1:8082`
- **Coexistencia:** el Funnel existente de `app-entrenamiento` en el puerto `<puerto-publico-otra-app>` (`https://<servidor>.<tailnet>.ts.net` → `http://127.0.0.1:<puerto-otra-app>`) permanece intacto.

Comando de publicación persistente:

```bash
tailscale funnel --bg --https=<puerto-publico> http://127.0.0.1:8082
```

Revisar la configuración activa:

```bash
tailscale funnel status
```

Comprobar salud por HTTPS desde fuera del servidor:

```bash
curl -s https://<servidor>.<tailnet>.ts.net:<puerto-publico>/actuator/health
```

Desactivar solo el Funnel de esta app (si fuera necesario):

```bash
tailscale funnel --https=<puerto-publico> off
```

> [!CAUTION]
> No ejecutar `tailscale funnel reset` en el servidor: eso eliminaría también el Funnel de `app-entrenamiento` en el puerto `<puerto-publico-otra-app>`.

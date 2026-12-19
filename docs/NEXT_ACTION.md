# Próxima acción

La próxima sesión empieza acá.

## T45. Script de actualización y guía de despliegue

Quinta tarea del paso 6 (publicación en el servidor). Crea el script para actualizar la app a mano en el servidor (probado en la Mac) y la guía de despliegue con los pasos de instalación y operación (decisión 63).

### Qué hacer

- Aplicar la decisión 63 (actualización manual con script; el despliegue automático queda para después) y la decisión 65 (sin copias de seguridad).
- Crear un script de actualización ejecutable (por ejemplo `scripts/actualizar.sh` o `actualizar.sh` en la raíz):
  - Verifica que exista `.env` y que `docker-compose.prod.yml` sea válido (`config`).
  - Trae los últimos cambios del repositorio (`git pull --ff-only`, permitiendo omitirlo para poder probar en local en la Mac).
  - Reconstruye y levanta el stack con `docker compose -f docker-compose.prod.yml up -d --build`.
  - Espera a que `/actuator/health` responda `UP` (devolviendo código distinto de 0 y mostrando logs si no levanta).
- Crear una guía de despliegue (por ejemplo `docs/DESPLIEGUE.md`): requisitos en el servidor (Docker, Compose, Git), clonado del repo, armado de `.env` a partir de `.env.example` (`openssl rand -base64 48` para `JWT_SECRET`, `DB_PASSWORD` y el primer admin opcional), primer arranque, cómo actualizar con el script, cómo ver logs y estado, y aclaración de que la app solo escucha en `127.0.0.1` lista para publicar con Tailscale Funnel (T47) y que no hay copias de seguridad (decisión 65).
- Probar el script en la Mac contra `docker-compose.prod.yml` con un `.env` temporal y limpiar contenedores, volúmenes y el `.env` temporal al terminar.

### Archivos

- Nuevos: script de actualización (por ejemplo `scripts/actualizar.sh`) y guía de despliegue (por ejemplo `docs/DESPLIEGUE.md`).
- Para consultar, sin cambios: `docker-compose.prod.yml`, `Dockerfile`, `.env.example`.

### Terminado cuando

- El script falla claramente si falta `.env` o si las variables obligatorias no están configuradas.
- El script construye/actualiza el stack en la Mac, espera hasta que `/actuator/health` responde `UP` y sale con código 0; si falla, devuelve código distinto de 0.
- La guía de despliegue cubre instalación inicial, configuración de `.env`, actualización manual, revisión de logs/salud y referencia a Tailscale Funnel (sin entrar aún al servidor).
- No quedan contenedores, volúmenes ni archivos `.env` de prueba en el repo y `docker-compose.yml` de desarrollo sigue intacto.

### Fuera de alcance

- Acceso al servidor, instalación remota y configuración de Tailscale Funnel (T46 a T48).
- Copias de seguridad (descartadas en decisión 65) y despliegue automático.

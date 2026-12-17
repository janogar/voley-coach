# Mapa del proyecto

Dónde está cada cosa y cómo se conecta. Describe lo que existe; las reglas que lo gobiernan están en `DECISIONS.md`. Se actualiza en el mismo commit que mueve, crea o borra paquetes, endpoints o migraciones.

## Estructura del repo

| Ruta | Qué es |
|---|---|
| `CLAUDE.md` | Qué leer al empezar una sesión |
| `docs/` | `diseno.md` (cómo es la app), `DECISIONS.md`, `PROJECT_MAP.md`, `CURRENT_STATE.md`, `NEXT_ACTION.md`, `SESSION_LOG.md`, `ACUERDOS.md`, `HISTORIAL.md` y `REUTILIZAR_SEGURIDAD.md` (qué se trae de la app Entrenamiento) |
| `.claude/skills/` | Flujo de trabajo para Claude: `tarea`, `cierre`, `acordar` y `encadenar` |
| `.claude/agents/` | Subagentes que usa `/tarea`: `explore` (lee) e `implementer` (escribe) |
| `.claude/settings.json` | Comandos de git bloqueados (push, merge, reset y otros) |
| `.agents/skills/` | Las mismas cuatro skills en la versión para Antigravity |
| `pom.xml`, `mvnw` | Maven de un solo módulo (`./mvnw`). `frontend-maven-plugin` baja Node a `web/node` y arma la web en `prepare-package`; `maven-resources-plugin` la copia a `target/classes/static`; los tests de Vitest corren en `verify` |
| `docker-compose.yml` | PostgreSQL 18 de desarrollo, en `127.0.0.1:5434` (base, usuario y contraseña `voley`). Entrenamiento usa el 5433 |
| `.claude/launch.json` | Cómo arranca la app desde el panel de vista previa: `java -jar` del jar, puerto 8082 |
| `src/main/java/com/voleycoach/` | Código del backend. Hoy: `VoleyCoachApplication` y `config/SpaConfig` (sirve la web y devuelve `index.html` en las rutas de la web; `/api`, `/actuator` y los archivos que faltan dan 404) |
| `src/main/resources/application.properties` | Puerto 8082 (`PUERTO`), solo `127.0.0.1` (`DIRECCION`) y base por `DB_URL`, `DB_USER`, `DB_PASSWORD`. Hibernate solo valida |
| `src/main/resources/db/migration/` | Migraciones Flyway. Todavía ninguna |
| `src/test/java/com/voleycoach/` | `VoleyCoachApplicationTest` (arranque contra PostgreSQL 18 con Testcontainers), `config/SpaConfigTest` y `support/PostgresTestcontainersConfig` |
| `web/` | React 19, Vite 8, TypeScript 6 y Mantine 9. `src/Inicio.tsx` es la página de prueba, con su test. En desarrollo, `npm run dev` usa el puerto 5174 y reenvía `/api` y `/actuator` al 8082 |

## Endpoints

Solo `GET /actuator/health`, que es público.

## Cómo correr la app

1. `docker compose up -d`
2. `./mvnw clean verify` arma `target/voley-coach-0.0.1-SNAPSHOT.jar` con la web adentro.
3. `java -jar target/voley-coach-0.0.1-SNAPSHOT.jar` y abrir `http://localhost:8082`.

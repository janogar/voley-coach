# Volley Coach

**Volley Coach** is a full-stack web application and offline-first Progressive Web App (PWA) designed to replace paper sheets when planning, running, and logging volleyball practices.

Coaches plan sessions on a desktop or laptop, explain animated drills courtside on a tablet (even without reliable gym Wi-Fi), and record attendance, actual durations, and player notes once practice wraps up.

---

## Screenshots

All names and data shown are made up.

![Drill editor on a desktop screen, showing the animated 2D volleyball court](docs/capturas/editor.webp)

<img src="docs/capturas/modo-cancha.webp" alt="Court mode on a phone, presenting a drill courtside" width="260">

---

## Key Features

- **Animated 2D Drill Editor** — Full-scale 15 × 28 m horizontal court built with Konva (`react-konva`): positions, coaches, balls, carts, cones, hoops, fixed basketball hoops, tapes, zones, arrows, text, curved Bézier trajectories, step-by-step animation playback, 50-step undo/redo, grid snapping, and auto-generated SVG thumbnails.
- **Drill Library & Training Builder** — Search and filter drills by goal, level, player count, and equipment. Assemble multi-block practices (library drills or free blocks) with automatic total duration and max required equipment calculation, real player assignments from team rosters, autosave with optimistic concurrency (`409` conflict handling), and one-click drill updates from the library.
- **Offline-First Court Mode** — Fullscreen presentation view designed for tablets with Screen Wake Lock, touch-friendly animated playback, per-block timers with local persistence, and temporary freehand drawing over the court. Cached locally with Service Worker + IndexedDB (`idb`) so practices can be opened and explained without an internet connection.
- **Local-First Practice Logging & Sync** — Record completed blocks, actual minutes (prefilled from the court timer), general session notes, attendance (`Present` / `Absent` / `Late`), and per-player notes. Changes save locally first in IndexedDB and sync sequentially when online, with full conflict resolution on version mismatches.
- **Teams, Rosters & Calendar** — Manage teams (archive/unarchive) and rosters (activate/deactivate players), browse practices in weekly or monthly calendar views, filter by team, and duplicate/cancel/reactivate sessions.
- **Modern UI & Security** — Light/dark theme toggle, responsive sidebar/bottom navigation, JWT authentication (`15 min` access token in memory) with rotating `HttpOnly` refresh cookies (`30 days`), automatic lockout, audit logging, and strict per-user data isolation.

---

## Tech Stack

### Backend
- **Java 21** & **Spring Boot 4** (Spring Web, Spring Data JPA, Spring Security, OAuth2 Resource Server / JWT, Validation, Actuator)
- **PostgreSQL 18** & **Flyway** migrations (`ddl-auto=validate`)
- **Maven Wrapper** (`./mvnw`) with `frontend-maven-plugin` to build and package the web app into a single JAR

### Frontend (`web/`)
- **React 19**, **TypeScript**, **Vite 8**, **React Router 8**
- **Mantine 9** (`@mantine/core`, `@mantine/hooks`), **Lucide React**, **Plus Jakarta Sans**
- **Konva** / **react-konva** (2D animated court editor & playback)
- **vite-plugin-pwa** & **idb** (Service Worker app shell + IndexedDB offline storage)

### Testing
- **672 automated tests** passing in `./mvnw clean verify`:
  - **176 backend tests** (JUnit 5 + Testcontainers with PostgreSQL 18)
  - **496 frontend tests** (Vitest + Testing Library + `fake-indexeddb`)

The same command runs on GitHub Actions on every push to `main` and `desarrollo` and on pull requests ([`.github/workflows/tests.yml`](.github/workflows/tests.yml)).

---

## Local Quick Start

### Prerequisites
- Java 21
- Docker & Docker Compose (for local PostgreSQL 18 and Testcontainers tests)

### Run locally

1. **Start PostgreSQL 18** (exposed on `127.0.0.1:5434`):
   ```bash
   docker compose up -d
   ```
   The default database user and password in `docker-compose.yml` are for local development only.

2. **Build, test, and package** (compiles backend, builds `web/`, copies static assets into the JAR, and runs backend + Vitest tests):
   ```bash
   ./mvnw clean verify
   ```

3. **Set required environment variables and run:**
   ```bash
   export JWT_SECRET="$(openssl rand -base64 48)"   # minimum 32 bytes
   export ADMIN_EMAIL="admin@example.com"          # optional, used on first boot
   export ADMIN_PASSWORD="your-strong-password"    # minimum 10 characters

   java -jar target/voley-coach-0.0.1-SNAPSHOT.jar
   ```

4. Open **`http://localhost:8082`** in Chrome/Firefox (note: Safari does not persist `Secure` cookies over `http://localhost`; production runs over HTTPS).

### Create users

There is no user management screen: accounts are created through the API.

The first admin is created on first boot from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, only if no admin exists yet, and must change that password before doing anything else. With the app running:

```bash
API=http://localhost:8082

# 1. Sign in as the admin; the access token lasts 15 minutes
TOKEN=$(curl -s "$API/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"your-strong-password"}' \
  | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')

# 2. Change the temporary password and keep the new access token
TOKEN=$(curl -s "$API/api/yo/password" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"passwordActual":"your-strong-password","passwordNueva":"example-new-admin-password"}' \
  | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')

# 3. Create a coach account
curl -i "$API/api/usuarios" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"nombre":"Example","apellido":"Coach","email":"coach@example.com","password":"example-coach-password"}'
```

The last call returns `201`, or `409` if the email is already in use. It always creates a `COACH`; the password must be at least 10 characters and at most 72 bytes, and the new user has to change it on first sign-in.

Other admin endpoints (same `Authorization` header):

| Endpoint | What it does |
|---|---|
| `GET /api/usuarios` | List all accounts |
| `POST /api/usuarios/{id}/reset-password` | Set a temporary password, body `{"password"}` |
| `POST /api/usuarios/{id}/bloquear` | Lock an account |
| `POST /api/usuarios/{id}/desbloquear` | Unlock an account |

---

## Project Structure

```text
├── .github/workflows/              # GitHub Actions: build and tests
├── src/main/java/com/voleycoach/   # Spring Boot REST API (config, security, controller, service, model, repository, dto, init)
├── src/main/resources/db/migration/# Flyway SQL migrations (V1–V8)
├── src/test/java/com/voleycoach/   # JUnit 5 + Testcontainers tests
├── web/                            # React + Vite + Mantine + Konva PWA
├── Dockerfile                      # Multi-stage JDK 21 -> JRE 21 Alpine image
├── docker-compose.yml              # Local PostgreSQL 18
├── docker-compose.prod.yml         # Production Compose stack (app + PostgreSQL)
├── .env.example                    # Environment variable template
├── scripts/actualizar.sh           # Manual production update & healthcheck script
└── docs/                           # Architecture, design, decisions, and deployment guide
```

---

## Deployment

For Docker / Compose production deployment, environment variables, HTTPS reverse proxy setup, and update instructions, see [`Dockerfile`](Dockerfile), [`docker-compose.prod.yml`](docker-compose.prod.yml), [`.env.example`](.env.example), and [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md).

---

## License

All rights reserved — portfolio & public showcase repository.

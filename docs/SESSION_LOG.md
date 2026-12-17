# Registro de sesiones

Una entrada breve por sesión de trabajo, escrita con `/cierre`. La más nueva va primero.

## 2026-12-17 — T4. Login, sesión y cambio de contraseña en la web

- **Objetivo:** que la web pida login, mantenga la sesión y permita cambiar la contraseña, adaptando la app Entrenamiento.
- **Resultado:** cliente de la API propio, sesión recuperada al recargar, páginas de login, cambio de contraseña y no encontrada, e inicio con el nombre del usuario. La API rechaza una contraseña nueva igual a la actual. Decisión 26. A diferencia de Entrenamiento, los pedidos a `/api/auth/` van sin el token (con uno vencido, cerrar sesión daría 401) y cerrar sesión espera la renovación en curso.
- **Verificaciones:** `./mvnw clean verify` en verde: 75 tests del backend y 36 de la web. `npm run lint` sin errores. No se probó a mano en el navegador.
- **Pendientes:** dos puntos vistos de paso (ver "Problemas conocidos"). La prueba a mano queda para T5.

## 2026-12-17 — T3. Contraseñas, bloqueos, auditoría y alta de coaches

- **Objetivo:** completar en la API el manejo de contraseñas y cuentas, adaptado de la app Entrenamiento.
- **Resultado:** migración `V2`, `POST /api/yo/password`, los cinco endpoints de `/api/usuarios` y `GET /api/auditoria`. Decisión 25. A diferencia de Entrenamiento, el rol se controla solo en `SecurityConfig`, los fallos simultáneos se cuentan todos (bloqueo de fila) y una cuenta con bloqueo manual no puede cambiar su contraseña. No se auditan los intentos con un email inexistente ni contra una cuenta inactiva o ya bloqueada.
- **Verificaciones:** `./mvnw clean test` en verde: 74 tests. No se probó a mano con la app corriendo ni se comprobó con git que Entrenamiento siga sin cambios.
- **Pendientes:** cinco puntos vistos de paso (ver "Problemas conocidos"). T4 queda acordada en `NEXT_ACTION.md`.

## 2026-12-17 — T2. Usuarios y login en la API

- **Objetivo:** tener usuarios, login con renovación de sesión y el primer administrador, adaptados de la app Entrenamiento.
- **Resultado:** migración `V1` (`usuario` y `refresh_token`), `POST /api/auth/login`, `/refresh` y `/logout`, `GET /api/yo`, reglas de acceso y `PrimerAdmin`. El margen de 60 segundos usa una columna propia, `reemplazado_en`, separada de `revocado_en`. Decisiones 23 y 24. T3 queda acordada en `NEXT_ACTION.md`.
- **Verificaciones:** `./mvnw clean verify` en verde: 42 tests del backend y 3 de Vitest. Con la app corriendo contra una base temporal en Docker: sin `JWT_SECRET` no arranca, el administrador inicial entra, `/api/yo` da 403 con el cambio pendiente y su rol al sacar la marca a mano, y el token reemplazado funciona dentro del margen y cierra todas las sesiones después.
- **Pendientes:** la app no arranca desde el panel de vista previa sin `JWT_SECRET` en el entorno, y el margen de 60 segundos después de cerrar sesión (ver "Problemas conocidos").

## 2026-12-17 — T1. Esqueleto del proyecto

- **Objetivo:** dejar el backend, la base y la web funcionando vacíos, con la estructura de la app Entrenamiento.
- **Resultado:** proyecto Maven (`com.voleycoach`, Spring Boot 4.1, Java 21), PostgreSQL 18 propio en Docker (puerto 5434), Flyway sin migraciones, web con Mantine y página de prueba que consulta `/actuator/health`, y la web incluida en el jar. Decisiones 16 a 22. Repositorio privado `janogar/voley-coach` creado y conectado como `origin`, sin subir nada. Primer commit de la rama `desarrollo`.
- **Verificaciones:** `./mvnw clean verify` en verde: 5 tests del backend y 3 de Vitest; lint sin errores. Con la app corriendo contra la base de Docker, la página mostró "Servidor conectado" y la consola no tuvo errores.
- **Pendientes:** ninguno. T2 queda acordada en `NEXT_ACTION.md`.

## 2026-12-17 — Diseño inicial y forma de trabajo

- **Objetivo:** definir la app y traer la forma de trabajo y la seguridad de la app Entrenamiento.
- **Resultado:** `diseno.md` con pantallas, datos y etapas; skills, agentes y documentos de trabajo; análisis de la seguridad reutilizable en `REUTILIZAR_SEGURIDAD.md`. Sin código ni commits.
- **Verificaciones:** la seguridad se revisó leyendo el código; no se corrieron los tests de la otra app.
- **Pendientes:** acordar las propuestas de T1 (`NEXT_ACTION.md`).

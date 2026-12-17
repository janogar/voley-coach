# Próxima acción

La próxima sesión empieza acá.

## T2. Usuarios y login en la API

Segunda tarea del paso 1. Adapta de la app Entrenamiento el login con token de acceso y renovación, y el primer administrador. Contraseñas, bloqueos, auditoría y alta de coaches van en T3; la web, en T4.

### Acordado con el usuario (2026-12-17, en el cierre de T1)

- **Alcance:** tabla de usuarios, login, renovar y cerrar sesión con cookie propia, y el primer administrador por variables de entorno.
- **Decisión 23 (entra a `DECISIONS.md` al cerrar T2):** la contraseña tiene al menos 10 caracteres, igual que en Entrenamiento.
- Lo demás sale de las decisiones 17 (seguridad copiada de Entrenamiento), 18 (alta por el administrador) y 19 (sesión de 30 días y margen de 60 segundos).

### Qué hacer

- Migración `V1` con las tablas `usuario` (nombre, apellido, email único sin distinguir mayúsculas, hash de la contraseña, rol `ADMIN` o `COACH`, activo, debe cambiar la contraseña) y `refresh_token` (solo se guarda el hash SHA-256).
- `POST /api/auth/login`, `/refresh` y `/logout`, y `GET /api/yo`. Access token JWT de 15 minutos (HS256) con el id y el rol. Refresh token en la cookie `voley_refresh`: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/auth`, 30 días.
- Renovar rota el token. Un token ya reemplazado se acepta durante 60 segundos y devuelve otro par sin cerrar las demás sesiones; pasado ese margen, presentarlo cierra todas las sesiones del usuario.
- El 401 de un login fallido no dice si falló el email o la contraseña. Un usuario inactivo no entra ni renueva.
- `JWT_SECRET` obligatorio de al menos 32 bytes: sin él, la app no arranca. Un secreto de prueba en `src/test/resources/config/application.properties`.
- Primer administrador desde `ADMIN_EMAIL` y `ADMIN_PASSWORD` si no hay ninguno, con cambio de contraseña obligatorio. Sin esas variables, la app arranca igual.
- Reglas de acceso: sin sesión solo sirven `/api/auth/*` y la web (GET fuera de `/api` y `/actuator`); lo demás pide token. Con "debe cambiar la contraseña" en el token, todo da 403 (el endpoint para cambiarla llega en T3). Errores 401 y 403 en JSON (`ProblemDetail`).
- Dependencias nuevas: `spring-boot-starter-security`, `spring-boot-starter-oauth2-resource-server`, `spring-boot-starter-validation` y `spring-security-test`. Sin Swagger todavía.
- `server.address` sigue en `127.0.0.1` hasta que T3 permita cambiar la contraseña inicial.

### Archivos

- Nuevos en `src/main/java/com/voleycoach/`: `config/SecurityConfig`, `security/`, `controller/` (`AuthController`, `RefreshTokenCookie`, `YoController`, `ApiExceptionHandler`), `service/` (`LoginService`, `RefreshTokenService`, `excepcion/`), `model/`, `repository/`, `dto/`, `init/PrimerAdmin`.
- Nuevos: `V1__usuarios.sql`, los tests de cada pieza, y cambios en `pom.xml` y `application.properties`.
- Documentos: los de `docs/` que actualiza `/cierre`.
- De referencia, solo lectura, en `/Users/janogarcia/Documents/proyecto app entrenamiento/app-entrenamiento/` (paquete `com/entrenamiento/app_entrenamiento/`): los de `docs/REUTILIZAR_SEGURIDAD.md`.

### Terminado cuando

- `./mvnw clean verify` en verde, con tests de: login correcto e incorrecto, usuario inactivo, rotación del refresh token, margen de 60 segundos, reutilización pasado el margen, cookie y token vencido, rutas públicas y protegidas, y primer administrador.
- Con la app corriendo contra la base de Docker, el administrador inicial inicia sesión y `GET /api/yo` responde con su rol.
- Nada de Entrenamiento cambia.

### Fuera de alcance

- Cambio y reseteo de contraseña, bloqueo tras intentos fallidos, auditoría y alta de coaches (T3).
- Páginas de login y de sesión en la web (T4).
- Códigos de invitación, registro público y avisos push.

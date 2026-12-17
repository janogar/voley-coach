# Próxima acción

La próxima sesión empieza acá.

## T3. Contraseñas, bloqueos, auditoría y alta de coaches

Tercera tarea del paso 1. Adapta de la app Entrenamiento el cambio y reseteo de contraseña, los bloqueos, el registro de acciones sensibles y el alta de usuarios por el administrador. Solo la API; la web va en T4.

### Acordado con el usuario (2026-12-17, en el cierre de T2)

- **Decisión 25 (entra a `DECISIONS.md` al cerrar T3):** "Bloqueo. 5 contraseñas incorrectas seguidas impiden iniciar sesión 15 minutos, sin cerrar las sesiones abiertas. El administrador puede bloquear y desbloquear a mano; ese bloqueo sí cierra las sesiones."
- **Cuentas:** el administrador crea y lista usuarios. Desactivar y reactivar queda para cuando haya otros coaches; para cortar el acceso alcanza con el bloqueo manual.
- **Red:** `server.address` sigue en `127.0.0.1` hasta la publicación del paso 6. Sin HTTPS, otro dispositivo no guarda la cookie de sesión. Solo se corrige el comentario de `application.properties`.
- **Auditoría:** registra login fallido, bloqueo automático, bloqueo manual, desbloqueo, reseteo de contraseña y alta de usuario.
- Lo demás sale de las decisiones 17 (seguridad copiada de Entrenamiento), 18 (alta por el administrador), 19 (sesión), 23 (mínimo de 10 caracteres) y 24 (403 con la contraseña temporal sin cambiar).

### Qué hacer

- Migración `V2`: en `usuario`, `intentos_fallidos`, `bloqueado_hasta` y `bloqueo_manual`; tabla `evento_auditoria` (tipo, actor, afectado, fecha y detalle), sin emails ni nombres en el detalle.
- `POST /api/yo/password`: pide la contraseña actual y la nueva. Cierra todas las sesiones del usuario y devuelve un par nuevo, ya sin la marca de cambio pendiente. Es lo único que pide token y responde con la contraseña temporal sin cambiar.
- Solo para el administrador (403 para un coach):
  - `POST /api/usuarios`: crea un `COACH` con nombre, apellido, email y contraseña temporal, que tiene que cambiar al entrar. Email repetido: 409.
  - `GET /api/usuarios`: lista todas las cuentas, sin el hash.
  - `POST /api/usuarios/{id}/reset-password`: asigna una contraseña temporal y cierra las sesiones de ese usuario.
  - `POST /api/usuarios/{id}/bloquear` y `/desbloquear`. No puede bloquearse a sí mismo. Desbloquear levanta también el bloqueo automático.
  - `GET /api/auditoria`: del más nuevo al más viejo.
- Bloqueo automático: al quinto fallo seguido, 15 minutos sin poder iniciar sesión; un login correcto reinicia la cuenta. El 401 es el mismo de siempre, sin decir que está bloqueado. Renovar la sesión sigue funcionando durante el bloqueo automático, pero no con el bloqueo manual.
- Toda contraseña nueva (cambio, reseteo y alta) tiene entre 10 caracteres y 72 bytes, el límite de BCrypt. Una sola validación para las tres y para `PrimerAdmin`, que hoy tiene la suya.

### Archivos

- Nuevos en `src/main/java/com/voleycoach/`: `service/` (`PasswordService`, `BloqueoService`, `AuditoriaService`, `UsuarioService` y las excepciones que falten), `controller/` (`UsuarioController`, `AuditoriaController`), `model/` (`EventoAuditoria`, `TipoEventoAuditoria`), `repository/` y `dto/`.
- Cambian: `config/SecurityConfig`, `controller/YoController`, `controller/ApiExceptionHandler`, `service/LoginService`, `service/RefreshTokenService`, `security/UsuarioPrincipal`, `security/UsuarioDetailsService`, `model/Usuario`, `repository/UsuarioRepository`, `init/PrimerAdmin` y el comentario de `server.address` en `application.properties`.
- Nuevos: `V2__contrasenas_y_bloqueos.sql` y los tests de cada pieza. Cambian los tests de T2 que haga falta.
- Documentos: los de `docs/` que actualiza `/cierre`.
- De referencia, solo lectura, en `/Users/janogarcia/Documents/proyecto app entrenamiento/app-entrenamiento/` (paquete `com/entrenamiento/app_entrenamiento/`): los de `docs/REUTILIZAR_SEGURIDAD.md` y `controller/UsuarioController`.

### Terminado cuando

- `./mvnw clean test` en verde, con tests de: cambio de contraseña (correcto, actual incorrecta, nueva demasiado corta o larga, sesiones cerradas), contraseña temporal que solo deja cambiarla, reseteo, alta (correcta y email repetido), lista sin hash, bloqueo automático (al quinto fallo, vencimiento, sesión abierta que sigue renovando), bloqueo manual y desbloqueo, auditoría de cada evento, y 403 para un coach en todo lo del administrador.
- Un login fallido queda en la auditoría aunque la respuesta sea 401.
- Nada de Entrenamiento cambia.

### Fuera de alcance

- Desactivar, reactivar o borrar cuentas.
- Páginas de la web (T4).
- Códigos de invitación, registro público y avisos push.

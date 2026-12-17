# Seguridad que se reutiliza de la app Entrenamiento

Revisado el 2026-12-17 leyendo el código, en el commit `8953f1f`. No se corrieron sus tests. Es una propuesta: lo que se apruebe pasa a `DECISIONS.md`.

**Origen (solo lectura):** `/Users/janogarcia/Documents/proyecto app entrenamiento/app-entrenamiento/`. Las rutas de abajo son relativas a su paquete base `src/main/java/com/entrenamiento/app_entrenamiento/`.

**Conclusión:** se puede reutilizar casi entera. Se copia y se adapta; no se comparte código ni base de datos, así cada app sigue siendo independiente.

## Se copia casi igual

| Qué | Archivos |
|---|---|
| Reglas de acceso, BCrypt y firma de tokens | `config/SecurityConfig.java` |
| Usuario autenticado y errores 401/403 en JSON | `security/` (4 clases) |
| Login, renovación y logout | `controller/AuthController.java`, `controller/RefreshTokenCookie.java`, `service/LoginService.java`, `service/RefreshTokenService.java` |
| Cambio y reset de contraseña | `service/PasswordService.java` |
| Bloqueo: 15 minutos tras 5 contraseñas incorrectas, y manual del administrador | `service/BloqueoService.java` |
| Registro de acciones sensibles | `service/AuditoriaService.java`, `model/EventoAuditoria.java` |
| Primer administrador desde variables de entorno | `init/PrimerAdmin.java` |
| Errores de la API | `controller/ApiExceptionHandler.java`, `service/excepcion/` |
| Sesión en la web | `web/src/api/cliente.ts`, `web/src/api/sesion.ts`, `web/src/api/errores.ts`, `web/src/sesion/`, `web/src/paginas/Login.tsx`, `web/src/paginas/CambiarPassword.tsx` |

También se adaptan sus tests: `AuthControllerTest`, `PasswordControllerTest`, `BloqueoControllerTest`, `AuditoriaControllerTest`, `SeguridadRutasTest`, `PrimerAdminTest` y los de `UsuarioService`, `PasswordService`, `BloqueoService`, `RefreshTokenService` y `AuditoriaService`.

Las migraciones V4, V6, V7 y V8, más la tabla `usuario` de V1, se reescriben como una migración inicial limpia.

## Cambia

1. **Roles.** `ADMIN` y `COACH`. Las jugadoras son fichas de un equipo, no usuarios: no entran a la app.
2. **Alta de usuarios.** Se adapta `crearEntrenador`: el administrador crea al coach con una contraseña temporal, que tiene que cambiar al entrar. No hay registro público.
3. **`Usuario`.** Se quitan `entrenador`, `usaPesoCorporal`, `usaRpe` y `usaClips`.
4. **Nombre de la cookie.** Las cookies no distinguen puertos. Si las dos apps se publican en el mismo nombre (`erreme.tail7a67d4.ts.net`), ambas usarían `refresh_token` en `/api/auth`: entrar en una pisaría la sesión de la otra. Acá se llama `voley_refresh`.
5. **Secreto propio.** `JWT_SECRET` distinto del de Entrenamiento, para que un token de una app no sirva en la otra.

## Hay que resolver por el uso sin conexión

La app Entrenamiento no funciona sin internet, así que esto es nuevo:

1. **Mala señal.** Al renovar la sesión, el token viejo se anula. Si la respuesta se pierde, el dispositivo vuelve a mandar el viejo, la API lo toma como robado y **cierra todas las sesiones**, también la de la PC. Propuesta: aceptar el token recién reemplazado durante 60 segundos.
2. **Duración.** La sesión vence a los 7 días sin uso. Propuesta: 30 días, para no tener que iniciar sesión en la cancha.
3. **Abrir sin internet.** Si no hay red, la app tiene que abrir con los entrenamientos ya descargados, sin mandar al login. El cliente actual ya ayuda: solo termina la sesión ante un 401, no ante un error de red.
4. **Datos guardados en la tablet.** Cerrar sesión borra la copia local, porque tiene nombres y notas de jugadoras. Si hay registros sin enviar, primero avisa.

## No se trae por ahora

- Códigos de invitación y registro público: sirven más adelante, si otros coaches se registran solos.
- Reasignación, baja y borrado programado de cuentas.
- Avisos push y funciones por jugador.

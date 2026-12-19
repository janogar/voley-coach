# Próxima acción

La próxima sesión empieza acá.

## T42. Límite de intentos en el cambio de contraseña

Segunda tarea del paso 6 (publicación en el servidor). Hoy `POST /api/yo/password` acepta intentos sin límite con la contraseña actual incorrecta. Al terminar, esos errores suman al mismo contador que el login.

### Qué hacer

- Aplicar la decisión 61, que amplía la 25. Las decisiones 19, 24, 26 y 27 no cambian.
- **Contar el error:** una contraseña actual incorrecta suma uno a `usuario.intentos_fallidos`. Al llegar a 5 seguidos, entre login y cambio de contraseña, se bloquea por 15 minutos, con las constantes que ya tiene `BloqueoService`. La respuesta sigue siendo 400 con "La contraseña actual no es correcta.", también en el quinto error.
- **Que el contador quede guardado:** `PasswordService.cambiar` es transaccional y la `DatosInvalidosException` deshace todo lo hecho ahí, así que un intento sumado en esa misma transacción se pierde. `LoginService` lo resuelve sin transacción propia, para que el fallo se confirme antes de lanzar el error. `cambiar` ya tiene bloqueada la fila del usuario: sumar desde adentro con una transacción nueva (`REQUIRES_NEW`) se quedaría esperando ese bloqueo.
- **Con el bloqueo vigente:** el cambio se rechaza antes de mirar la contraseña, con 403 y "Demasiados intentos. Probá de nuevo en unos minutos.". Ese intento no suma ni alarga el bloqueo, igual que en el login. El bloqueo manual y el usuario inactivo siguen con su 403 de hoy.
- **Cambio correcto:** vuelve el contador a cero, como un login correcto. Una contraseña nueva inválida o igual a la actual no suma.
- **Sesiones:** el bloqueo automático no cierra las abiertas (decisión 25).
- **Auditoría:** el bloqueo registra `BLOQUEO_AUTOMATICO`, como hoy. El error suelto no registra `LOGIN_FALLIDO`, porque no es un login; tampoco se agrega un tipo de evento nuevo.

### Archivos

- `src/main/java/com/voleycoach/service/PasswordService.java` y `BloqueoService.java`.
- `src/main/java/com/voleycoach/controller/YoController.java`, solo si hace falta para que el contador quede guardado.
- Tests: `src/test/java/com/voleycoach/controller/PasswordControllerTest.java` y `src/test/java/com/voleycoach/service/BloqueoServiceTest.java`. `conLaActualIncorrectaDa400YNadaCambia` hoy afirma que el error no suma: hay que actualizarlo.
- Para consultar, sin cambios previstos: `LoginService.java`, `Usuario.java` (`estaBloqueado`) y `BloqueoControllerTest.java`.

No hace falta migración ni tocar la web: `CambiarPassword.tsx` ya muestra el mensaje que manda el servidor.

### Terminado cuando

- Cinco contraseñas actuales incorrectas seguidas dan 400 y dejan al usuario bloqueado por 15 minutos: ni el login ni el cambio funcionan, aunque la contraseña sea la correcta, y el cambio da 403 con el mensaje nuevo.
- Los errores de login y de cambio suman juntos (por ejemplo, 3 y 2).
- Durante el bloqueo, una sesión abierta se sigue renovando; al vencer los 15 minutos, el cambio vuelve a funcionar.
- Un cambio correcto deja el contador en cero, y una contraseña nueva inválida no suma.
- Cinco errores simultáneos no pierden intentos.
- Hay tests de cada punto, y `./mvnw clean test` pasa.

### Fuera de alcance

- Límite por IP, librerías de límite de pedidos y cambios en las reglas del login.
- Borrado de refresh tokens (T43) y todo lo del despliegue (T44 a T48).
- Pantallas de usuarios y de auditoría.

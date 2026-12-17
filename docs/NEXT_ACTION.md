# Próxima acción

La próxima sesión empieza acá.

## T4. Login, sesión y cambio de contraseña en la web

Cuarta tarea del paso 1. La web pasa de la página de prueba a pedir login, mantener la sesión y permitir el cambio de contraseña, adaptando `web/src/api/` y `web/src/sesion/` de la app Entrenamiento. La API ya existe (T2 y T3); solo cambia una regla de la contraseña nueva.

### Acordado con el usuario (2026-12-17, en el cierre de T3)

- **Decisión 26 (entra a `DECISIONS.md` al cerrar T4):** "Contraseña nueva. Tiene que ser distinta de la actual."
- **Librerías:** solo se suma `react-router`. Los pedidos a la API van con un cliente propio chico. Sin TanStack Query, openapi-fetch ni MSW: TanStack Query se decide en el paso 2, cuando haya listas.
- **Usuarios:** la pantalla de administración de usuarios se hace cuando haya más coaches, no en el paso 1.
- Lo demás sale de las decisiones 17 (seguridad adaptada de Entrenamiento), 19 (sesión de 30 días y margen de 60 segundos), 23 (mínimo de 10 caracteres), 24 (403 con la contraseña temporal sin cambiar) y 25 (bloqueo).

### Qué hacer

- **API:** `POST /api/yo/password` responde 400 si la nueva es igual a la actual. Va después de comprobar que la actual es correcta.
- **Cliente de la API:**
  - Manda el access token como `Bearer`. El token vive solo en memoria, nunca en `localStorage`.
  - Ante un 401 fuera de `/api/auth/`, hace una sola renovación compartida por todos los pedidos en curso y repite cada pedido una vez.
  - Solo un 401 de la renovación termina la sesión; un error de red o del servidor, no.
  - Toda respuesta que no es 2xx se convierte en un error con el `title` y el `detail` de la API.
- **Sesión:** al abrir o recargar la página se recupera con `POST /api/auth/refresh`. Si no hay red, muestra un aviso con un botón para reintentar, sin mandar al login. El id, el rol y la marca de cambio pendiente se leen del access token, porque `GET /api/yo` da 403 con el cambio pendiente.
- **Páginas:**
  - `/login`: email y contraseña. Muestra el mensaje de la API y, al entrar, vuelve a la página que se había pedido.
  - `/cambiar-password`: actual, nueva y repetición. Con el cambio pendiente es la única página disponible, además de cerrar sesión. Al terminar guarda el token nuevo y va al inicio.
  - Inicio: deja de ser la página de prueba. Pide sesión, muestra el nombre del usuario y permite cambiar la contraseña y cerrar sesión.
  - Una ruta que no existe muestra "Página no encontrada".
- **Cerrar sesión:** llama a `POST /api/auth/logout`, borra el token y va al login.

### Archivos

- Nuevos en `web/src/`: `api/` (`cliente.ts`, `errores.ts`, `sesion.ts`), `sesion/` (`token.ts`, `contexto.ts`, `ProveedorSesion.tsx`, `RequiereSesion.tsx`), `paginas/` (`Login.tsx`, `CambiarPassword.tsx`, `NoEncontrada.tsx`) y sus tests.
- Cambian: `web/src/main.tsx`, `web/src/Inicio.tsx` y su test, `web/package.json` y `web/package-lock.json`, `service/PasswordService` y `PasswordControllerTest`.
- Documentos: los de `docs/` que actualiza `/cierre`.
- De referencia, solo lectura, en `/Users/janogarcia/Documents/proyecto app entrenamiento/app-entrenamiento/web/src/`: `api/cliente.ts`, `api/errores.ts`, `api/sesion.ts`, `sesion/ProveedorSesion.tsx`, `sesion/RequiereSesion.tsx`, `sesion/contexto.ts`, `sesion/token.ts`, `paginas/Login.tsx` y `paginas/CambiarPassword.tsx`. Su cliente usa openapi-fetch y TanStack Query: se adapta sin ellos.

### Terminado cuando

- `./mvnw clean verify` en verde y `npm run lint` sin errores en `web/`.
- Tests de la web: login correcto e incorrecto, recuperación de la sesión al recargar, aviso sin red que no lleva al login, una sola renovación para varios 401 simultáneos, fin de la sesión con un 401 de la renovación, cambio de contraseña (correcto, repetición distinta y error de la API), cambio pendiente que solo deja ver esa página, y cierre de sesión.
- Test de la API: la contraseña nueva igual a la actual da 400 y no cambia nada.
- El access token no se guarda en `localStorage` ni en `sessionStorage`.
- Nada de Entrenamiento cambia.

### Fuera de alcance

- Pantallas de usuarios y de auditoría.
- Abrir la app sin conexión, instalarla y los datos guardados en el dispositivo (paso 4).
- Menú definitivo y páginas del paso 2 en adelante.
- Recuperar la contraseña por email.

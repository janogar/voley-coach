# Próxima acción

La próxima sesión empieza acá.

## T5. Cierre del paso 1: revisión y prueba a mano

Quinta y última tarea del paso 1. T1 a T4 están terminadas y con tests, pero el login y la sesión no se probaron a mano en el navegador. Esta tarea prueba la app como un usuario, revisa el código del paso 1 y deja el paso cerrado.

### Qué hacer

- **Prueba a mano en el navegador**, con el jar armado y la base de desarrollo (ver "Cómo correr la app" en `PROJECT_MAP.md`):
  - Entrar como administrador con una contraseña incorrecta y con la correcta.
  - Recargar la página: la sesión sigue.
  - Cambiar la contraseña: incorrecta, repetición distinta, igual a la actual y correcta.
  - Crear un coach por la API (todavía no hay pantalla) y entrar con su contraseña temporal: solo se ve el cambio de contraseña.
  - Cerrar sesión y recargar: pide login.
  - Detener el servidor y recargar con la página abierta en desarrollo: aparece el aviso con "Reintentar", sin ir al login.
  - Abrir una ruta que no existe, y `/cambiar-password` sin sesión: después del login vuelve a esa página.
  - Comprobar en Safari si la cookie `Secure` se guarda en `http://localhost`.
- **Revisión del código del paso 1:** errores, casos borde y diferencias con `DECISIONS.md`.
- **Lista para el usuario:** lo que aparezca, más los "Problemas conocidos" de `CURRENT_STATE.md`, con una recomendación para cada punto: corregir ahora, dejar para un paso posterior o no hacer nada. **Proponer al usuario y acordar** qué se corrige en T5 antes de tocar código.

### Archivos

- Para la prueba no cambia ninguno. Los que se corrijan salen de la lista acordada.
- Documentos: los de `docs/` que actualiza `/cierre`. Al cerrar el paso, la lista de tareas del paso 1 pasa a `HISTORIAL.md`.

### Terminado cuando

- Cada punto de la prueba a mano en el navegador está hecho, con su resultado.
- El usuario decidió sobre cada punto de la lista, y lo acordado para T5 está corregido y con test.
- `./mvnw clean verify` en verde y `npm run lint` sin errores en `web/`.

### Fuera de alcance

- Pantallas de usuarios y de auditoría.
- Definir o empezar las tareas del paso 2.
- Publicar en el servidor (paso 6).

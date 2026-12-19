# Próxima acción

La próxima sesión empieza acá.

## T34. Pantalla de registro con conexión

Tercera tarea del paso 5. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 5: tareas"). Crea la pantalla de registro con conexión para marcar qué bloques se hicieron, anotar minutos reales y la nota general, marcar el entrenamiento como realizado y volverlo a planificado. Se abre desde el armado y el calendario, que pasan a mostrar el estado "realizado" y dejan el armado de solo lectura cuando está realizado. La asistencia y notas por jugadora llegan en T35, y el uso sin conexión en T36 y T37.

### Qué hacer

- Leer las decisiones 2, 11, 53, 54, 55, 57 y 60.
- Agregar `REALIZADO` al tipo `EstadoEntrenamiento` y los tipos de `RegistroResponse` y `RegistroRequest` en `web/src/entrenamientos/tipos.ts`.
- Crear la pantalla de registro en `/entrenamientos/:id/registro` (envuelta en `Marco`, marcando Calendario como activo):
  - carga `GET /api/entrenamientos/{id}/registro` y muestra fecha, hora, equipo, objetivo y estado;
  - lista todos los bloques en orden con título, tipo, duración prevista como referencia, switch o checkbox de hecho (arrancan hechos si no hay dato) y campo numérico opcional de minutos reales (0 a 600);
  - campo de nota general (hasta 4000 caracteres);
  - guardado automático (`PUT /api/entrenamientos/{id}/registro`) con cola de un pedido a la vez y control de versión (409: avisa que cambió desde otro dispositivo y permite recargar); preserva cualquier dato de `jugadoras` ya guardado al reenviar el `PUT` para no borrarlo;
  - botones "Marcar como realizado" (cuando está `PLANIFICADO`) y "Volver a planificado" (cuando está `REALIZADO`, sin borrar lo cargado); con el entrenamiento `CANCELADO`, muestra aviso y deja el registro de solo lectura;
  - enlace para volver al armado o al calendario.
- En `Calendario`: mostrar el estado "realizado" (con badge o etiqueta diferenciada), ofrecer acceso directo al registro del entrenamiento, y ocultar o deshabilitar cancelar y reactivar cuando está realizado (duplicar y borrar siguen permitidos).
- En `Entrenamiento` (armado): mostrar el estado "realizado", agregar acceso al registro ("Abrir registro"), y cuando el entrenamiento está realizado dejar el plan de solo lectura (sin editar fecha, hora, objetivo, bloques, asignaciones ni actualizar desde biblioteca, con aviso claro de que para editar el plan hay que volverlo a planificado desde el registro).
- Tests de Vitest cubriendo la nueva pantalla de registro, el guardado automático y 409, marcar realizado / volver a planificado, y los cambios de estado y solo lectura en `Calendario` y `Entrenamiento`.

### Archivos

- `web/src/main.tsx`.
- `web/src/Marco.tsx`.
- `web/src/entrenamientos/tipos.ts`.
- `web/src/paginas/Registro.tsx` (nuevo).
- `web/src/paginas/Registro.test.tsx` (nuevo).
- `web/src/paginas/Calendario.tsx` y `web/src/paginas/Calendario.test.tsx`.
- `web/src/paginas/Entrenamiento.tsx` y `web/src/paginas/Entrenamiento.test.tsx`.
- `web/src/Inicio.test.tsx` (si hace falta para la nueva ruta).
- `docs/PROJECT_MAP.md` y `docs/CURRENT_STATE.md` (al cerrar).

### Terminado cuando

- Se puede abrir el registro de un entrenamiento desde el calendario y desde el armado, marcar bloques hechos o no hechos, editar minutos reales y nota general, y los cambios se guardan solos.
- "Marcar como realizado" y "Volver a planificado" cambian el estado sin perder lo cargado; con un 409 se avisa sin pisar nada y se puede recargar.
- En el calendario y el armado se ve el estado "realizado", y con el entrenamiento realizado el armado queda de solo lectura y no ofrece cancelar ni reactivar.
- Los tests nuevos y existentes pasan con `./mvnw clean verify` y `npm run lint` sin errores.

### Fuera de alcance

- Asistencia y notas por jugadora (T35).
- Uso sin conexión, guardado local, envío pendiente y avisos de offline o choque completo (T36 y T37).
- Tiempos del cronómetro en el registro (T38).
- Últimos realizados en el inicio (T39).
- Cambios en el backend.

### Verificación pendiente

- Chequeo menor en tablet física cuando el usuario la tenga a mano: sensación táctil del dibujo libre con dedo/lápiz, pantalla completa (Android) y Wake Lock prolongado (T31 se validó en celular por Tailscale HTTPS y en navegador con el servidor apagado).

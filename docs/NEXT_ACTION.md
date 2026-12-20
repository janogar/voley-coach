# Próxima acción

La próxima sesión empieza acá.

## T54. Inicio: el próximo entrenamiento arriba, con sus ejercicios dibujados

Sexta tarea del paso 7. Destacar el próximo entrenamiento arriba en la pantalla de inicio (`Inicio.tsx` / `ProximoEntrenamiento.tsx`) mostrando las canchas en miniatura de sus bloques con ejercicio (decisiones 67 y 68), reutilizando `MiniaturaCancha`.

### Qué hacer

- En `web/src/entrenamientos/ProximoEntrenamiento.tsx`, cargar el detalle (`GET /api/entrenamientos/{id}` -> `EntrenamientoCompleto`) de cada entrenamiento próximo encontrado y mostrar las miniaturas (`MiniaturaCancha`) de sus bloques de tipo `EJERCICIO` (con su título y usando `b.ejercicio.dibujo`). Si un entrenamiento próximo no tiene bloques con ejercicio (o mientras carga / si falla la carga del detalle), manejarlo con elegancia sin romper la tarjeta ni bloquear el acceso al entrenamiento o al modo cancha.
- Revisar `web/src/Inicio.tsx` (ancho del contenedor y jerarquía visual) para que el próximo entrenamiento quede destacado arriba con espacio suficiente para las miniaturas de sus ejercicios, manteniendo los últimos realizados y los accesos rápidos debajo.
- Actualizar y agregar tests en `web/src/entrenamientos/ProximoEntrenamiento.test.tsx` (y `web/src/Inicio.test.tsx` si corresponde), verificar `npm --prefix web run lint` y correr `./mvnw clean verify` (requiere Docker).

### Archivos

- `web/src/entrenamientos/ProximoEntrenamiento.tsx`
- `web/src/entrenamientos/ProximoEntrenamiento.test.tsx`
- `web/src/Inicio.tsx`
- `web/src/Inicio.test.tsx`

### Terminado cuando

- En el inicio, el próximo entrenamiento aparece arriba con las `MiniaturaCancha` de sus bloques `EJERCICIO` (posiciones iniciales y flechas del primer movimiento, sin mostrar miniaturas para bloques `LIBRE`).
- Si el entrenamiento próximo no tiene ejercicios dibujados, o si falla la carga de su detalle, la tarjeta sigue mostrando los datos del entrenamiento y los accesos ("Abrir en la cancha" y enlace al armado).
- `npm --prefix web run lint` y `./mvnw clean verify` pasan en verde.

### Fuera de alcance

- Cambios en el backend, en `Cancha.tsx`, en `ModoCancha.tsx` o en `UltimosRealizados.tsx`.
- Despliegue al servidor (T55).

### Verificación pendiente

- En T48 quedaron salteadas por decisión del usuario la prueba real de PWA instalada en modo avión (`sw.js` + registro sin conexión) y un reinicio en vivo del servidor; se pueden retomar en T55 o cuando el usuario quiera.
- La revisión visual manual en navegador/tablet (incluyendo el safe area en iOS del menú inferior de T50 y las miniaturas de T52/T53/T54) queda para T55 o cuando el usuario pruebe.

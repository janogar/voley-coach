# Próxima acción

La próxima sesión empieza acá.

## T53. Miniatura en cada bloque con ejercicio del armado del entrenamiento

Quinta tarea del paso 7. Mostrar la cancha en miniatura (posiciones iniciales y flechas del primer movimiento, decisiones 67 y 68) en cada bloque con ejercicio dentro del armado del entrenamiento (`Entrenamiento.tsx`), reutilizando `MiniaturaCancha`.

### Qué hacer

- Mostrar `MiniaturaCancha` en cada bloque de tipo `EJERCICIO` en `web/src/paginas/Entrenamiento.tsx`, usando `b.ejercicio.dibujo` cuando el bloque ya tiene su copia guardada y `b.miniatura` (tomada de `ejercicio.miniatura` al agregar desde la biblioteca) mientras todavía no terminó el guardado. Los bloques `LIBRE` no muestran miniatura.
- Agregar el campo opcional `miniatura?: unknown` a `BloqueArmado` en `web/src/entrenamientos/armado.ts` (y conservarlo/limpiarlo adecuadamente al fusionar la respuesta del servidor, sin enviarlo en el `PUT`).
- Actualizar y agregar tests en `web/src/paginas/Entrenamiento.test.tsx` (y `web/src/entrenamientos/armado.test.ts` si corresponde), verificar `npm --prefix web run lint` y correr `./mvnw clean verify` (requiere Docker).

### Archivos

- `web/src/entrenamientos/armado.ts`
- `web/src/entrenamientos/armado.test.ts`
- `web/src/paginas/Entrenamiento.tsx`
- `web/src/paginas/Entrenamiento.test.tsx`

### Terminado cuando

- Cada bloque `EJERCICIO` en `Entrenamiento.tsx` muestra su `MiniaturaCancha` (tanto en bloques cargados/guardados con `ejercicio.dibujo`, en bloques recién agregados desde la biblioteca antes del guardado usando `miniatura`, como en entrenamientos realizados de solo lectura), y los bloques `LIBRE` no muestran miniatura.
- Al actualizar un bloque desde la biblioteca, la miniatura refleja el dibujo actualizado.
- `npm --prefix web run lint` y `./mvnw clean verify` pasan en verde.

### Fuera de alcance

- Miniaturas en la pantalla de inicio (T54).
- Cambios en el backend, en `Cancha.tsx` o en `ModoCancha.tsx`.
- Despliegue al servidor (T55).

### Verificación pendiente

- En T48 quedaron salteadas por decisión del usuario la prueba real de PWA instalada en modo avión (`sw.js` + registro sin conexión) y un reinicio en vivo del servidor; se pueden retomar en T55 o cuando el usuario quiera.
- La revisión visual manual en navegador/tablet (incluyendo el safe area en iOS del menú inferior de T50 y las miniaturas de T52/T53) queda para T55 o cuando el usuario pruebe.

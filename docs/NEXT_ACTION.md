# Próxima acción

La próxima sesión empieza acá.

## T52. Miniaturas en la biblioteca y en la ventana para agregar un ejercicio

Cuarta tarea del paso 7. Mostrar la cancha en miniatura (posiciones iniciales y flechas del primer movimiento, decisiones 67 y 68) en cada tarjeta de la biblioteca y en la ventana para elegir/agregar un ejercicio al entrenamiento, usando un componente reutilizable (que también servirá en T53 y T54) y los colores actuales de la cancha (decisión 69).

### Qué hacer

- Agregar `miniatura` al tipo `EjercicioResumen` en `web/src/ejercicios/tipos.ts`.
- Crear un componente liviano y reutilizable `web/src/editor/MiniaturaCancha.tsx` (SVG) que dibuje la cancha con sus colores actuales (decisión 69), las posiciones iniciales y las flechas del primer movimiento a partir de `miniatura` o `dibujo`, reutilizando `resolverEstadosDePasos`, `muestrearRecorrido`, `ESTILO_RECORRIDO` y las coordenadas/estilos de `web/src/editor/`.
- Mostrar la miniatura en cada tarjeta de `web/src/paginas/Biblioteca.tsx` y en cada opción de `web/src/entrenamientos/ElegirEjercicio.tsx`.
- Agregar y actualizar tests (`web/src/editor/MiniaturaCancha.test.tsx`, `web/src/paginas/Biblioteca.test.tsx` y `web/src/paginas/Entrenamiento.test.tsx`), verificar `npm --prefix web run lint` y correr `./mvnw clean verify` (requiere Docker).

### Archivos

- `web/src/ejercicios/tipos.ts`
- `web/src/editor/MiniaturaCancha.tsx`
- `web/src/editor/MiniaturaCancha.test.tsx`
- `web/src/paginas/Biblioteca.tsx`
- `web/src/paginas/Biblioteca.test.tsx`
- `web/src/entrenamientos/ElegirEjercicio.tsx`
- `web/src/paginas/Entrenamiento.test.tsx`

### Terminado cuando

- `MiniaturaCancha` renderiza la cancha con los colores de la decisión 69, las posiciones iniciales y las flechas del primer movimiento (decisión 68), y tolera dibujos vacíos o sin movimientos.
- La biblioteca (`Biblioteca.tsx`) y la ventana para agregar un ejercicio (`ElegirEjercicio.tsx`) muestran la miniatura de cada ejercicio usando el campo `miniatura` de la API.
- `npm --prefix web run lint` y `./mvnw clean verify` pasan en verde.

### Fuera de alcance

- Miniaturas en los bloques del armado del entrenamiento (T53) e inicio (T54).
- Cambios en el backend o en `Cancha.tsx` del editor.
- Despliegue al servidor (T55).

### Verificación pendiente

- En T48 quedaron salteadas por decisión del usuario la prueba real de PWA instalada en modo avión (`sw.js` + registro sin conexión) y un reinicio en vivo del servidor; se pueden retomar en T55 o cuando el usuario quiera.
- La revisión visual manual en navegador/tablet (incluyendo el safe area en iOS del menú inferior de T50) queda para T55 o cuando el usuario pruebe.

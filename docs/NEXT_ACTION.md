# Próxima acción

La próxima sesión empieza acá.

## T27. Dibujo a mano alzada sobre la cancha

Cuarta tarea del paso 4. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 4: tareas"). Suma al modo cancha el dibujo temporal a mano alzada sobre la cancha (con el dedo, un lápiz o el mouse). La instalación/PWA y el uso sin conexión llegan desde T28.

### Qué hacer

- Leer las decisiones 2, 6 y 47, y en `diseno.md` la sección 3 (pantalla 6).
- Capa de dibujo a mano alzada temporal sobre la cancha en bloques con ejercicio (`ModoCancha.tsx` y un módulo/componente dedicado en `web/src/entrenamientos/`, p. ej. `CapaDibujoLibre.tsx` o `trazosLibres.ts` + componente):
  - Activar/desactivar el modo dibujo desde la barra del modo cancha (o dibujar directamente sobre la cancha sin interferir con botones ni gestos de scroll de la página: `touch-action: none` en la capa de trazos con Pointer Events para soportar dedo, lápiz/Apple Pencil y mouse).
  - Tres colores bien visibles sobre la cancha (p. ej. rojo, amarillo y blanco o azul oscuro/rojo/amarillo — contrastados sobre la cancha) con selector táctil cómodo.
  - Deshacer el último trazo y borrar todo (deshabilitados cuando no hay trazos).
  - Temporal (decisión 47): los trazos viven solo en memoria, no se guardan en el servidor y se borran automáticamente al cambiar de bloque (`Anterior`/`Siguiente`) y al salir del modo cancha.
  - Los trazos deben escalar correctamente con el tamaño de la cancha (coordenadas normalizadas o en el espacio de la cancha `28 × 15`) y convivir con la reproducción animada del ejercicio y pantalla completa.
- Tests: dibujar trazos (con distintos colores), deshacer último trazo, borrar todo, borrado automático al cambiar de bloque, que no aparezca en bloques libres y que el modo cancha siga funcionando igual con animación y cronómetro.

### Archivos

- En `web/src/entrenamientos/`: nuevo módulo/componente de trazos a mano alzada y su test.
- En `web/src/paginas/`: `ModoCancha.tsx` y `ModoCancha.test.tsx`.
- `docs/PROJECT_MAP.md` (si se agregan módulos nuevos).

### Terminado cuando

- Sobre un bloque con ejercicio se puede dibujar a mano alzada con dedo, lápiz o mouse eligiendo entre tres colores, deshacer el último trazo y borrar todo.
- Los trazos se borran solos al cambiar de bloque o al salir del modo cancha, y no se guardan en el servidor.
- Los bloques libres no muestran herramientas de dibujo sobre cancha y la reproducción/cronómetro siguen funcionando igual.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Guardar dibujos a mano alzada en el servidor o en el ejercicio.
- Herramientas de edición (grosor variable, goma por píxel, formas geométricas, rehacer).
- Instalación/PWA y uso sin conexión (T28 a T30), registro post-entrenamiento (paso 5) y librerías nuevas.

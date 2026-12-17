# Próxima acción

La próxima sesión empieza acá.

## T11. Marcas

Sexta tarea del paso 2. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 2: tareas"). Agrega al editor las marcas sobre la cancha: tapes (líneas y zonas), flechas, zonas de color y texto, con controles de tamaño.

### Acordado con el usuario (2026-12-17, en el cierre de T10)

- **Tapes (líneas y zonas):** dos botones en la paleta ("Tape línea" y "Tape zona"), ambos con `tipo: "tape"` (para que el backend cuente el material `tape`) y `forma: "linea" | "zona"`. La línea trae manejadores arrastrables en sus dos extremos; la zona es un rectángulo con borde de cinta (sin relleno) redimensionable. Color por defecto blanco, editable (blanco + los 5 colores de materiales).
- **Flechas:** botón "Flecha" (`tipo: "flecha"`) que agrega una flecha recta con dos manejadores arrastrables (inicio y punta) además de poder moverla entera, con selector de color (negro + 5 colores) y estilo de trazo (continua / punteada).
- **Zonas de color y controles de tamaño:** botón "Zona" (`tipo: "zona"`) que agrega un rectángulo semitransparente dibujado debajo de jugadoras y materiales para no taparlos, con selector de los 5 colores y controles de tamaño tanto con manejadores arrastrables en la cancha como con ancho/alto (en metros) en la paleta al seleccionarla (y lo mismo para "Tape zona").
- **Texto:** botón "Texto" (`tipo: "texto"`) que agrega una etiqueta editable desde un campo de texto en la paleta al seleccionarla, con selector de tamaño (chico / mediano / grande) y color (negro + 5 colores).

### Qué hacer

- Leer las decisiones 28, 32 y 33, en `diseno.md` la sección 4 (elementos de marcas) y el "Formato del dibujo" de la sección 6 (`tape`, `flecha`, `zona`, `texto`).
- Extender `web/src/editor/modelo.ts` con los 4 tipos de marcas (ids únicos, geometría en metros dentro del área de 15 × 28 m, colores, estilo de flecha, contenido y tamaño de texto, y funciones puras para editar dimensiones, extremos, propiedades y borrado).
- Extender `web/src/editor/Paleta.tsx` con la sección "Marcas" (Tape línea, Tape zona, Flecha, Zona, Texto) y los controles contextuales al seleccionar cada marca (color, trazo, ancho/alto en metros, texto y tamaño de letra).
- Extender `web/src/editor/Cancha.tsx` para dibujar zonas y tapes debajo de jugadoras y materiales, flechas y textos encima, con selección, arrastre y manejadores de extremos/tamaño en la cancha.
- Conectar las nuevas acciones en `web/src/paginas/Editor.tsx` (disparando el guardado automático existente).
- Tests de Vitest: modelo (alta, movimiento, edición de extremos/tamaño/color/trazo/texto, límites y borrado) y editor (agregar/soltar marcas, editar propiedades y tamaños, y verificar el JSON que se guarda en el PUT).
- Actualizar `docs/PROJECT_MAP.md` si cambia la descripción de `web/src/editor/`.

### Archivos

- `web/src/editor/modelo.ts`, `web/src/editor/Paleta.tsx`, `web/src/editor/Cancha.tsx` y `web/src/paginas/Editor.tsx`, con sus tests (`modelo.test.ts`, `Editor.test.tsx`).
- `docs/PROJECT_MAP.md`.

### Terminado cuando

- En el editor se pueden agregar (clic o arrastre), mover, seleccionar y borrar tapes (líneas y zonas), flechas, zonas de color y textos, y los cambios se guardan solos.
- Los tapes línea y las flechas permiten arrastrar sus extremos; las zonas y tapes zona permiten cambiar tamaño tanto con manejadores en la cancha como con ancho/alto en la paleta; las flechas permiten cambiar color y trazo; los textos permiten editar contenido, tamaño y color; las zonas quedan dibujadas debajo de jugadoras y materiales.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Los pasos y la animación (T12), y deshacer, duplicar, rotar, grilla y atajos (T13).
- Cambios en la API, salvo un error que aparezca al usarla.

# Próxima acción

La próxima sesión empieza acá.

## T14. Cierre del paso 2: revisión y prueba a mano

Novena y última tarea del paso 2. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 2: tareas"). Consiste en levantar la aplicación completa con PostgreSQL, revisar y probar a mano todo el flujo de biblioteca y editor implementado en el paso 2, y corregir detalles chicos si aparecen.

### Qué hacer

- Leer en `docs/PROJECT_MAP.md` "Cómo correr la app" y en `docs/diseno.md` las secciones 3 y 4.
- Levantar PostgreSQL (`docker compose up -d`) y la aplicación (`./mvnw spring-boot:run` o desde jar / Vite dev), y probar a mano el flujo completo:
  - Biblioteca: listar, buscar, filtrar por objetivo/nivel/jugadoras/material, crear, editar datos (y probar conflicto 409), duplicar y borrar con confirmación.
  - Editor base y materiales: jugadoras, coach, pelotas, carritos, conos, aros en el piso, aros de básquet en los fondos libres, varillas en la red y reparto equitativo.
  - Marcas: tapes de línea y zona, flechas (continua/punteada, extremos), zonas de color (redimensionado por esquinas y medidas) y texto (contenido, tamaño y color).
  - Pasos y animación: agregar, reordenar y borrar pasos, duración, visibilidad por paso, recorridos rectos y curvos con manejador y botón `Recto`, reproducir/pausar, paso a paso, repetir y velocidades.
  - Herramientas de edición: deshacer/rehacer, duplicar con pasos, rotar (`−15°` / `+15°`), `Alinear a la grilla` (`0,5 m`), atajos de teclado y guardado automático.
- Corregir bugs o ajustes chicos que aparezcan en la prueba a mano y agregar tests si hace falta.
- Correr `./mvnw clean verify` y `npm run lint` al terminar.

### Archivos

- Los que requieran ajustes chicos durante la revisión y prueba a mano (sin ampliar alcance).

### Terminado cuando

- El flujo completo de biblioteca y editor del paso 2 está probado a mano funcionando con PostgreSQL y sin errores en consola o red.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Funcionalidades nuevas del paso 3 (equipos, jugadoras, entrenamientos, calendario) o mejoras de producto fuera de bugs y ajustes chicos.

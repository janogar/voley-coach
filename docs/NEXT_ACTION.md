# Próxima acción

La próxima sesión empieza acá.

## T39. Últimos realizados en el inicio

Octava tarea del paso 5. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 5: tareas"). Implementa la decisión 58: mostrar en el inicio los últimos 5 entrenamientos realizados (con fecha, equipo y objetivo), abriendo su registro al tocar cualquiera de ellos.

### Qué hacer

- Leer las decisiones 2 y 58.
- Revisar `web/src/Inicio.tsx` y `web/src/entrenamientos/ProximoEntrenamiento.tsx` para seguir el mismo patrón de sección, carga, estado vacío, reintento y espera a `trasGuardar`.
- Mostrar en el inicio una sección "Últimos realizados" con los últimos 5 entrenamientos en estado `REALIZADO` (ordenados del más reciente al más antiguo), indicando fecha, equipo y objetivo (si tiene), cada uno como enlace directo a `/entrenamientos/:id/registro`. Si no hace falta cambiar la API, reutilizar `GET /api/entrenamientos?desde=&hasta=` (o evaluar si conviene consultar un rango razonable o agregar filtro/consulta acotada sin romper compatibilidad).
- Tests de Vitest cubriendo: listado de hasta 5 realizados en orden descendente (excluyendo planificados y cancelados), datos visibles (fecha, equipo, objetivo opcional), navegación al registro al tocar uno, estado vacío y reintento ante error.

### Archivos

- `web/src/Inicio.tsx`, `web/src/entrenamientos/ProximoEntrenamiento.tsx` (referencia) y nuevo componente (p. ej. `web/src/entrenamientos/UltimosRealizados.tsx`), más sus tests (`web/src/Inicio.test.tsx` y test del componente).
- `docs/PROJECT_MAP.md` y `docs/CURRENT_STATE.md` (al cerrar).

### Terminado cuando

- El inicio muestra los últimos 5 entrenamientos realizados con fecha, equipo y objetivo, del más reciente al más antiguo.
- Tocar uno abre `/entrenamientos/:id/registro`.
- Sin entrenamientos realizados muestra un estado vacío claro, y ante fallo de red ofrece reintentar.
- Los tests nuevos y existentes pasan con `./mvnw clean verify` y `npm run lint` sin errores.

### Fuera de alcance

- Historial y porcentaje de asistencia por jugadora o filtros avanzados en el inicio.
- Cierre del paso 5 / prueba a mano (T40).

### Verificación pendiente

- Chequeo menor en tablet física cuando el usuario la tenga a mano: sensación táctil del dibujo libre con dedo/lápiz, pantalla completa (Android) y Wake Lock prolongado (T31 se validó en celular por Tailscale HTTPS y en navegador con el servidor apagado).

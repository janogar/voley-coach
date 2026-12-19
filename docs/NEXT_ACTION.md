# Próxima acción

La próxima sesión empieza acá.

## T38. Tiempos del cronómetro en el registro

Séptima tarea del paso 5. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 5: tareas"). Completa la decisión 55: guarda los tiempos medidos con el cronómetro por bloque en modo cancha para prellenar los minutos reales de esos bloques en el registro (redondeados o convertidos coherentemente), sin pisar lo que ya se escribió a mano ni cambiar bloques donde no se usó el cronómetro.

### Qué hacer

- Leer las decisiones 2, 55 y 59.
- Guardar localmente por usuario y entrenamiento los tiempos medidos con el cronómetro de bloques (`useCronometroBloques.ts` / `ModoCancha.tsx`, por ejemplo en `copiaLocal.ts` o almacenamiento local por usuario que se limpie al cerrar sesión o cambiar de usuario, respetando la decisión 51).
- En `web/src/paginas/Registro.tsx`: al cargar un registro no cancelado, para cada bloque que todavía no tenga `minutosReales` guardados ni editados a mano y tenga tiempo medido en el cronómetro, prellenar sus minutos reales con el tiempo del cronómetro (y persistir/guardar normalmente, online u offline), permitiendo corregirlos a mano; nunca pisar valores ya guardados o editados manualmente, y dejar vacíos los bloques donde no se usó el cronómetro.
- Tests de Vitest cubriendo: medición en modo cancha y prellenado automático de minutos reales al abrir el registro (online y en `modo-offline`), no pisar minutos ya cargados o editados a mano, bloques sin cronómetro quedan vacíos, y limpieza al cerrar sesión / cambiar de usuario.

### Archivos

- `web/src/entrenamientos/useCronometroBloques.ts`, `web/src/paginas/ModoCancha.tsx`, `web/src/offline/copiaLocal.ts`, `web/src/paginas/Registro.tsx` (y sus tests).
- `docs/PROJECT_MAP.md` y `docs/CURRENT_STATE.md` (al cerrar).

### Terminado cuando

- Los bloques cronometrados en modo cancha aparecen con sus minutos reales prellenados al abrir el registro (con y sin conexión) y se pueden corregir.
- Lo ya guardado o escrito a mano en minutos reales nunca se pisa por el cronómetro; los bloques sin cronómetro quedan vacíos.
- Los tiempos guardados se limpian al cerrar sesión o cambiar de usuario.
- Los tests nuevos y existentes pasan con `./mvnw clean verify` y `npm run lint` sin errores.

### Fuera de alcance

- Últimos realizados en el inicio (T39).
- Cierre del paso 5 / prueba a mano (T40).
- Cambios en el backend.

### Verificación pendiente

- Chequeo menor en tablet física cuando el usuario la tenga a mano: sensación táctil del dibujo libre con dedo/lápiz, pantalla completa (Android) y Wake Lock prolongado (T31 se validó en celular por Tailscale HTTPS y en navegador con el servidor apagado).

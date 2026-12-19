# Próxima acción

La próxima sesión empieza acá.

## T26. Cronómetro por bloque, pantalla completa y pantalla siempre encendida

Tercera tarea del paso 4. La lista de tareas del paso está en `CURRENT_STATE.md` ("Paso 4: tareas"). Suma al modo cancha el cronómetro por bloque, la pantalla completa y mantener la pantalla encendida. El dibujo a mano llega en T27 y el uso sin conexión desde T28.

### Qué hacer

- Leer las decisiones 2, 6, 45 y 46, y en `diseno.md` la sección 3 (pantalla 6).
- Cronómetro por bloque (decisiones 45 y 46):
  - Si el bloque tiene duración prevista (`duracionMinutos`), cuenta regresiva desde esa duración; si no tiene duración, cuenta hacia arriba desde `00:00`.
  - Arranca siempre a mano (en pausa al abrir) con controles táctiles cómodos: iniciar/pausar y reiniciar el bloque actual.
  - Al llegar a `00:00` en cuenta regresiva y pasarse, sigue contando y muestra el tiempo de más (p. ej. `+01:23`, resaltado visualmente), sin sonido.
  - Cada bloque conserva su propio estado de tiempo transcurrido mientras no se salga del modo cancha; al cambiar de bloque, el cronómetro del bloque anterior queda en pausa y al volver retoma desde donde quedó.
  - Llevar la lógica del cronómetro a un módulo/hook puro y testeable en `web/src/entrenamientos/` (p. ej. `useCronometroBloques.ts` o `cronometro.ts` + hook).
- Pantalla completa:
  - Botón en la barra superior del modo cancha ("Pantalla completa" / "Salir de pantalla completa") usando la Fullscreen API sobre el contenedor del modo cancha.
  - Sincronizar el estado con `fullscreenchange` (por si se sale con Escape o gesto del dispositivo).
  - Si el navegador/dispositivo no soporta Fullscreen API (p. ej. iPhone o webview sin soporte) o rechaza la llamada, ocultar el botón o degradar sin romper nada.
- Pantalla siempre encendida:
  - Usar Screen Wake Lock API (`navigator.wakeLock.request('screen')`) mientras el modo cancha está abierto.
  - Liberar el bloqueo al desmontar/salir del modo cancha y volver a pedirlo cuando la pestaña vuelve a ser visible (`visibilitychange`).
  - Si el navegador no soporta `wakeLock` o falla el pedido, ignorarlo silenciosamente sin mostrar errores ni bloquear la pantalla.
- Tests: cuenta regresiva, paso a tiempo de más (sin sonido), cuenta hacia arriba sin duración, iniciar/pausar/reiniciar, conservar tiempo por bloque al cambiar de bloque y pausar el anterior, pantalla completa (con y sin soporte, y evento `fullscreenchange`) y wake lock (adquisición, liberación al desmontar, readquisición al volver visible y degradación sin soporte).

### Archivos

- En `web/src/entrenamientos/`: nuevo hook/módulo del cronómetro (p. ej. `useCronometroBloques.ts` y su test).
- En `web/src/paginas/`: `ModoCancha.tsx` y `ModoCancha.test.tsx`.
- `docs/PROJECT_MAP.md` (si se agregan módulos nuevos).

### Terminado cuando

- En bloques con duración el cronómetro hace cuenta regresiva y muestra el tiempo de más al pasarse, sin sonido; en bloques sin duración cuenta hacia arriba.
- Arranca a mano, se puede pausar y reiniciar, y cada bloque conserva su tiempo al ir y volver dentro del modo cancha.
- Se puede entrar y salir de pantalla completa cuando el navegador lo soporta, y el modo cancha pide mantener la pantalla encendida (y la libera al salir) sin romperse donde no hay soporte.
- `./mvnw clean verify` pasa en verde y `npm run lint` no da errores.

### Fuera de alcance

- Dibujo a mano alzada (T27), instalación/PWA y uso sin conexión (T28 a T30).
- Guardar tiempos reales en el servidor o marcar bloques como hechos (paso 5).
- Sonidos, vibración o alertas del navegador, cambios en el backend y librerías nuevas.

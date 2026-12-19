# Próxima acción

La próxima sesión empieza acá.

## T43. Borrado diario de los refresh tokens vencidos o revocados

Tercera tarea del paso 6 (publicación en el servidor). Hoy la tabla `refresh_token` acumula los tokens vencidos y los revocados sin borrarlos nunca. Al terminar, una tarea programada los elimina todos los días a las 04:00, hora de Argentina.

### Qué hacer

- Aplicar la decisión 62. La decisión 19 (rotación, margen de 60 segundos y detección de reutilización) no cambia.
- **Qué se borra:** los refresh tokens vencidos (`vence_en <= ahora`) o revocados (`revocado_en IS NOT NULL`), en una sola consulta en el repositorio.
- **Qué no se toca:** los tokens activos y los ya reemplazados pero todavía vigentes (`vence_en > ahora` y `revocado_en IS NULL`), para no perder la detección de reutilización mientras sigan dentro de sus 30 días.
- **Horario y ejecución:** habilitar `@EnableScheduling` (en `VoleyCoachApplication` o en una clase de configuración) y programar la limpieza con `@Scheduled(cron = "0 0 4 * * *", zone = "America/Argentina/Buenos_Aires")`.
- **Testeabilidad:** exponer el método de limpieza en `RefreshTokenService` devolviendo la cantidad borrada, para poder probarlo directamente sin esperar al reloj.

### Archivos

- `src/main/java/com/voleycoach/VoleyCoachApplication.java` (o `config/` si se habilita ahí el scheduling).
- `src/main/java/com/voleycoach/repository/RefreshTokenRepository.java` y `src/main/java/com/voleycoach/service/RefreshTokenService.java`.
- Tests: `src/test/java/com/voleycoach/service/RefreshTokenServiceTest.java`.
- Para consultar, sin cambios previstos: `RefreshToken.java`.

No hace falta migración ni tocar la web.

### Terminado cuando

- Los tokens vencidos (`vence_en <= ahora`) y los revocados (`revocado_en IS NOT NULL`, aunque todavía no hayan vencido) se borran y se devuelve la cantidad eliminada.
- Los tokens vigentes sin revocar y los reemplazados todavía vigentes sin revocar permanecen en la base.
- El proceso está programado a las 04:00 en `America/Argentina/Buenos_Aires` con `@EnableScheduling` activo en la aplicación.
- Hay tests de cada caso y `./mvnw clean test` pasa.

### Fuera de alcance

- Borrado de eventos de auditoría o de otras tablas.
- Imagen Docker, compose, script de actualización y despliegue (T44 a T48).

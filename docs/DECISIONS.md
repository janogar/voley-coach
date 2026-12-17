# Decisiones

Este documento registra decisiones ya tomadas por el usuario. No se modifican ni se amplían sin una decisión explícita.

Reglas de mantenimiento:

- La numeración es estable: otros documentos, las skills y los commits la citan ("decisión 2").
- Una decisión nueva se agrega al final con el número siguiente. Nunca se renumera.
- Si una decisión se reemplaza, se tacha y se indica el punto que la reemplaza; no se borra.

Documentos relacionados: `diseno.md` (cómo es la app), `PROJECT_MAP.md` (dónde está cada cosa), `CURRENT_STATE.md` (en qué estamos), `NEXT_ACTION.md` (qué sigue).

## Forma de trabajo

1. **Mismo flujo que la app Entrenamiento.** Documentos de trabajo en `docs/` y skills `tarea`, `cierre`, `acordar` y `encadenar`. Aprobada el 2026-12-17.
2. **Cada tarea es un commit** que compila y pasa los tests, con el código y los documentos juntos. Viene con el flujo de la decisión 1.
3. **Se trabaja en `desarrollo`.** Nunca se hace push ni merge a `main` sin la aprobación explícita del usuario. Viene con el flujo de la decisión 1.

## Producto

4. **Objetivo.** Planificar entrenamientos de vóley en la PC, explicarlos en la cancha y guardar un registro para repetirlos. Al principio la usa un solo coach; después tiene que poder escalar a otros. Aprobada el 2026-12-17.
5. **Vista 2D animada.** Los ejercicios se ven desde arriba y se animan por pasos. Aprobada el 2026-12-17.
6. **Dispositivos en la cancha.** iPad, tablet Android y notebook. Aprobada el 2026-12-17.
7. **Uso sin conexión.** En la cancha la app tiene que funcionar sin internet. Aprobada el 2026-12-17.
8. **Espacio.** Se dibuja siempre la cancha entera. Aprobada el 2026-12-17.
9. **Jugadoras.** El ejercicio se guarda con jugadoras genéricas por puesto; al usarlo en un entrenamiento se pueden asignar nombres reales. Aprobada el 2026-12-17.
10. **Equipos.** Un coach tiene dos o tres equipos. Aprobada el 2026-12-17.
11. **Registro del entrenamiento.** Qué se hizo, notas generales, asistencia y notas por jugadora. Aprobada el 2026-12-17.
12. **Aros.** Se incluyen los fijos de básquet del gimnasio y los aros en el piso. Aprobada el 2026-12-17.
13. **Varillas.** Van siempre en la red, y se pueden poner varias a lo largo de toda la red. Aprobada el 2026-12-17.

## Técnica

14. **Backend.** Java con Spring Boot. Aprobada el 2026-12-17.
15. **Servidor.** Una PC remota con Linux, en Argentina, la misma que aloja la app Entrenamiento. Aprobada el 2026-12-17.
16. **Tecnología.** La misma que Entrenamiento: Java 21, Spring Boot 4.1, PostgreSQL 18 con Flyway, React 19, Vite, TypeScript y Mantine, más Konva para la cancha. Aprobada el 2026-12-17.
17. **Seguridad.** Se copia y se adapta la de Entrenamiento, según `REUTILIZAR_SEGURIDAD.md`, con roles `ADMIN` y `COACH`. No se comparte código ni base de datos. Aprobada el 2026-12-17.
18. **Alta de usuarios.** Los crea el administrador con una contraseña temporal. No hay registro público. Aprobada el 2026-12-17.
19. **Sesión.** Dura 30 días sin uso. El token recién reemplazado se acepta durante 60 segundos, para que la mala señal no cierre la sesión. Aprobada el 2026-12-17.
20. **Dirección.** El mismo Tailscale Funnel de Entrenamiento en otro puerto, sin dominio propio. Aprobada el 2026-12-17.
21. **Orden de trabajo.** Primero usuarios y login, después el editor. Aprobada el 2026-12-17.
22. **Nombre provisorio.** `voley-coach`, con el paquete Java `com.voleycoach`. Aprobada el 2026-12-17.
23. **Contraseña.** Al menos 10 caracteres, igual que en Entrenamiento. Aprobada el 2026-12-17.
24. **Acceso.** Con la contraseña temporal sin cambiar, todo lo que pide sesión da 403, salvo el cambio de contraseña. `GET /actuator/health` es público; el resto de `/actuator` pide sesión. Aprobada el 2026-12-17.
25. **Bloqueo.** 5 contraseñas incorrectas seguidas impiden iniciar sesión 15 minutos, sin cerrar las sesiones abiertas. El administrador puede bloquear y desbloquear a mano; ese bloqueo sí cierra las sesiones. Aprobada el 2026-12-17.
26. **Contraseña nueva.** Tiene que ser distinta de la actual. Aprobada el 2026-12-17.
27. **Demora del bloqueo manual.** Aclara la 25: el bloqueo manual cierra las sesiones porque impide renovarlas, pero el acceso ya abierto puede seguir hasta 15 minutos. Lo mismo vale al resetear una contraseña. Aprobada el 2026-12-17.

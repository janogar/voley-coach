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

## Editor y biblioteca

28. **Área de dibujo.** Mide 15 × 28 m, como una cancha de básquet. La cancha de vóley va centrada, con 3 m libres a los lados y 5 m en los fondos. Los aros de básquet solo se ubican en el centro de cada fondo. Aprobada el 2026-12-17.
29. **Orientación.** En la pantalla la cancha va horizontal, con la red vertical en el medio. Los datos guardados no dependen de la orientación. Aprobada el 2026-12-17.
30. **Elementos ocultos.** En cada paso un elemento puede ocultarse, y eso se hereda a los pasos siguientes igual que la posición. Aprobada el 2026-12-17.
31. **Recorridos curvos.** Cada recorrido tiene como mucho un punto de control, que se arrastra para darle la curva; sin él, es recto. Aprobada el 2026-12-17.
32. **Datos del ejercicio.** Un solo objetivo de una lista fija (saque, recepción, armado, ataque, bloqueo, defensa, transición, juego y físico), más etiquetas libres. Nivel: inicial, intermedio o avanzado. La cantidad de jugadoras y los materiales se calculan del dibujo al guardar. Aprobada el 2026-12-17.
33. **Control del dibujo.** El backend hace un control liviano: versión 1, elementos con id único y tipo conocido, al menos un paso y un tamaño máximo. La forma de cada elemento la controla la web. Aprobada el 2026-12-17.
34. **Guardado automático.** El editor guarda unos 2 segundos después del último cambio y muestra "Guardando…", "Guardado" o "No se pudo guardar". Cada ejercicio tiene un número de versión: si otro dispositivo guardó antes, el backend responde 409 y la web avisa en lugar de pisar los cambios. Aprobada el 2026-12-17.
35. **Borrar ejercicios.** El borrado es definitivo y pide confirmación. Los entrenamientos guardan su propia copia, así que no pierden nada. Aprobada el 2026-12-17.
36. **Editor en tablet.** El editor está pensado para PC con mouse y teclado. En la tablet se puede abrir un ejercicio y reproducirlo; la edición táctil no se garantiza. Aprobada el 2026-12-17.

## Equipos, entrenamientos y calendario

37. **Archivar equipos y dar de baja jugadoras.** Un equipo se archiva y una jugadora se da de baja; las dos cosas se pueden revertir. El borrado definitivo pide confirmación y solo se permite si nunca se usaron en un entrenamiento, para no perder historial. Aprobada el 2026-12-18.
38. **Datos de la jugadora.** Solo el nombre (o apodo) es obligatorio. El número y el puesto son opcionales, con un solo puesto por jugadora, y el número se puede repetir en el equipo. Aprobada el 2026-12-18.
39. **Bloques sin ejercicio.** Un bloque sale de un ejercicio de la biblioteca o es libre, con título, duración y notas (entrada en calor, charla, pausa, elongación). Aprobada el 2026-12-18.
40. **Dibujo del bloque.** No se edita dentro del entrenamiento: en el bloque se cambian la duración y las notas. Para cambiar el dibujo se edita el ejercicio en la biblioteca y se toca "Actualizar desde la biblioteca" en el bloque. Aprobada el 2026-12-18.
41. **Nombres reales.** Completa la 9: se asignan a mano en cada bloque. La lista muestra las jugadoras activas del equipo, primero las del mismo puesto, y nadie se repite en un bloque. El nombre se ve debajo del círculo. Aprobada el 2026-12-18.
42. **Datos del entrenamiento.** Equipo, fecha, hora opcional y objetivo en texto libre; puede haber varios el mismo día. El equipo no se cambia después de crearlo. Al duplicar se eligen fecha y equipo; si el equipo es otro, se quitan los nombres asignados. Aprobada el 2026-12-18.
43. **Guardado del armado y materiales.** El armado se guarda solo y con número de versión, como el editor (decisión 34). Cada material muestra la cantidad máxima que pide un solo bloque, porque se reutilizan entre ejercicios. Aprobada el 2026-12-18.
44. **Calendario y orden sin librerías nuevas.** El calendario es una grilla propia y los bloques se ordenan con botones de subir y bajar, que también sirven en la tablet. Aprobada el 2026-12-18.

## Modo cancha y uso sin conexión

45. **Cronómetro.** Cuenta regresiva con la duración del bloque; si el bloque no tiene duración, cuenta hacia arriba. Arranca a mano y, al pasarse, muestra el tiempo de más, sin sonido. Aprobada el 2026-12-19.
46. **Cambio de bloque.** Siempre a mano, con anterior y siguiente. Cada bloque conserva su tiempo mientras no se salga del modo cancha. Aprobada el 2026-12-19.
47. **Dibujo a mano alzada.** Tres colores, deshacer y borrar todo. Es temporal: se borra al cambiar de bloque o al salir, y no se guarda con el entrenamiento. Aprobada el 2026-12-19.
48. **Notas del bloque en la cancha.** En un bloque con ejercicio se abren con un botón, porque la pantalla la ven todas; en uno libre se ven siempre. Aprobada el 2026-12-19.
49. **Qué se descarga.** Los entrenamientos planificados desde hoy hasta 14 días adelante, de todos los equipos. Se actualizan solos al abrir la app, al volver a ella y al recuperar la red. Aprobada el 2026-12-19.
50. **Entrar sin red.** Sin contraseña, si ya se entró antes en ese dispositivo. Solo se ven los entrenamientos descargados y el modo cancha. Quien tenga el dispositivo desbloqueado puede ver esos datos. Aprobada el 2026-12-19.
51. **Cerrar sesión y copia local.** Cerrar sesión borra la copia local, también sin red; en ese caso, el cierre en el servidor se completa al volver la conexión. Si la sesión vence sola, la copia queda oculta hasta volver a entrar, y se borra si entra otra persona. Aprobada el 2026-12-19.
52. **Prueba en la tablet.** Hasta publicar la app se prueba con `tailscale serve` desde la Mac, que da HTTPS solo a los dispositivos del usuario. No reemplaza a la 20. Aprobada el 2026-12-19.

## Registro del entrenamiento

53. **Carga y cierre del registro.** Completa la 11. El registro se puede abrir antes de terminar, por ejemplo para tomar asistencia al empezar, y se guarda solo. Al final se toca "Marcar como realizado"; "Volver a planificado" lo deshace sin borrar lo cargado. Aprobada el 2026-12-19.
54. **Plan de un entrenamiento realizado.** Queda bloqueado para no perder historial; el registro se puede seguir corrigiendo. Para cambiar el plan, primero se vuelve a planificado. Aprobada el 2026-12-19.
55. **Registro por bloque.** Hecho o no hecho, y los minutos reales. Todos vienen como hechos. Los minutos salen del cronómetro si se usó y se pueden corregir; lo escrito a mano no se pisa. Sin cronómetro quedan vacíos, con la duración prevista como referencia. Aprobada el 2026-12-19.
56. **Asistencia.** Presente, ausente o tarde. Empieza sin marcar, con un botón "Todas presentes". Se ven las jugadoras activas y las que ya tengan datos en ese registro. Aprobada el 2026-12-19.
57. **Notas.** Una general y una por jugadora en cada entrenamiento. Las individuales se abren con un toque y nunca se ven en modo cancha. Una jugadora con asistencia o notas no se puede borrar, solo dar de baja (decisión 37). Aprobada el 2026-12-19.
58. **Últimos realizados.** El inicio muestra los últimos 5, con fecha, equipo y objetivo; al tocar uno se abre su registro. Aprobada el 2026-12-19.
59. **Registro sin conexión.** Cada cambio se guarda primero en el dispositivo y se envía solo al volver la red, con el aviso "Cambios sin enviar". Amplía la 49: también quedan disponibles sin red los realizados de hoy y los que tengan cambios sin enviar, aunque sean de días anteriores. Completa la 51: al cerrar sesión con cambios sin enviar, la app avisa que se van a perder y pide confirmar; si entra otra persona, se borran. Aprobada el 2026-12-19.
60. **Registro cambiado en dos dispositivos.** La app avisa y el usuario elige cuál queda entero: el de ese dispositivo o el ya guardado. No se combinan. Aprobada el 2026-12-19.

## Publicación en el servidor

61. **Límite en el cambio de contraseña.** Amplía la 25: una contraseña actual incorrecta al cambiarla suma al mismo contador que el login. Con 5 errores seguidos, entre los dos, no se puede iniciar sesión ni cambiar la contraseña durante 15 minutos; las sesiones abiertas siguen. Aprobada el 2026-12-19.
62. **Limpieza de sesiones.** Los refresh tokens vencidos o revocados se borran todos los días a las 04:00, hora de Argentina. Aprobada el 2026-12-19.
63. **Despliegue.** Docker Compose, con los archivos en el repositorio y los secretos solo en el `.env` del servidor. Se actualiza a mano con un script; el despliegue automático queda para después. Aprobada el 2026-12-19.
64. **Puerto público.** Completa la 20: el <puerto-publico> de Tailscale Funnel, o el <puerto-de-reserva> si está ocupado. Aprobada el 2026-12-19.
65. **Sin copias de seguridad.** No se hacen copias de la base, ni periódicas ni antes de actualizar. Si falla el disco o se dañan los datos, se pierde todo. Aprobada el 2026-12-19.
66. **Datos iniciales.** La base del servidor empieza vacía; no se pasan los datos de la Mac. Aprobada el 2026-12-19.

## Aspecto

67. **Dirección visual.** La app se moderniza con los ejercicios dibujados como protagonistas: cada uno muestra su cancha en miniatura en el inicio, la biblioteca y el armado. Se renuevan los colores, la tipografía y los íconos, y en la tablet el menú pasa abajo. Se hace por partes. Aprobada el 2026-12-20.
68. **Miniatura de un ejercicio.** Muestra las posiciones iniciales y las flechas del primer movimiento. Aprobada el 2026-12-20.
69. **Colores de la cancha.** Quedan los actuales, arena y verde claro, para que se distingan los conos naranjas y las líneas de saque. El verde azulado es para los botones y el menú. Aprobada el 2026-12-20.
70. **Modo oscuro.** Sigue automático según el dispositivo, con los colores nuevos adaptados. Aprobada el 2026-12-20.
71. **Posición del menú.** En pantallas de menos de 1200 px de ancho va abajo, también en una ventana angosta en la PC; desde 1200 px, al costado. Aprobada el 2026-12-20.

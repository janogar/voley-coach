# App de coach de vóley: documento de diseño

Versión 1, 17/12/2026. Es un borrador para revisar antes de programar.

## 1. Objetivo

Planificar entrenamientos en la computadora, explicarlos en la cancha con una tablet o notebook y guardar un registro para consultarlos o repetirlos. Hoy esto se hace en papel.

Al principio hay un solo usuario. El diseño permite sumar otros coaches más adelante.

## 2. Decisiones tomadas

| Tema | Decisión |
|---|---|
| Vista | 2D desde arriba, animada por pasos |
| Dispositivos | PC para planificar; iPad, tablet Android y notebook en la cancha |
| Conexión | Hay wifi o datos, pero el modo cancha debe funcionar sin internet |
| Espacio | Cancha entera con zona libre alrededor |
| Jugadoras | Genéricas por puesto en la biblioteca; con nombre opcional en cada entrenamiento |
| Equipos | Dos o tres |
| Registro | Qué se hizo, notas generales, asistencia y notas por jugadora |
| Servidor | PC remota con Linux que ya aloja otra app |
| Desarrollo | Lo programa Claude; el coach prueba y decide |

## 3. Pantallas

1. **Inicio:** próximo entrenamiento, accesos rápidos y los últimos 5 realizados, con fecha, equipo y objetivo; cada uno abre su registro.
2. **Calendario:** entrenamientos por semana o mes, con filtro por equipo. Desde acá se crean, duplican, cancelan y borran.
3. **Biblioteca:** ejercicios con búsqueda y filtros por objetivo, nivel, cantidad de jugadoras y material.
4. **Editor de ejercicio:** cancha, paleta de elementos, pasos y vista previa.
5. **Armado de entrenamiento:** bloques ordenados con botones de subir y bajar, con un ejercicio de la biblioteca o libres; duración, tiempo total y lista automática de materiales, con la cantidad máxima que pide un solo bloque. Se guarda solo.
6. **Modo cancha:** pantalla completa que no se apaga, ejercicio animado con los nombres, anterior/siguiente, cronómetro por bloque y dibujo a mano alzada temporal. Se abre desde el inicio y desde el armado. Las notas de un bloque con ejercicio se ven con un botón; las de uno libre, siempre.
7. **Registro del entrenamiento:** qué bloques se hicieron y sus minutos reales, asistencia, nota general y una nota por jugadora. Se puede abrir antes de terminar y se guarda solo. Al final se marca como realizado; se puede volver a planificado sin perder lo cargado. Se abre desde el armado, el calendario, el modo cancha y la lista sin conexión.
8. **Equipos:** plantel con nombre, número y puesto. Los equipos se archivan y las jugadoras se dan de baja.

## 4. Editor de ejercicios

**Área de dibujo:** 15 × 28 m, con la cancha de vóley centrada (3 m libres a los lados y 5 m en los fondos). En la pantalla va horizontal, con la red vertical en el medio. El editor está pensado para PC; en la tablet se abre y se reproduce.

**Elementos**

- Jugadoras: armadora, central, punta, opuesta, líbero y coach.
- Pelotas y carritos de pelotas.
- Conos y aros en el piso.
- Aros de básquet fijos, que solo se ubican en el centro de cada fondo.
- Tapes: líneas o zonas marcadas en el piso.
- Varillas: siempre en la red, todas las que se quieran y en cualquier punto a lo largo. Se enganchan a la red al arrastrarlas, se pueden repartir a distancias iguales y sirven para marcar zonas de ataque o de armado.
- Flechas, zonas de color y texto.

**Animación**

- Cada ejercicio tiene uno o más pasos. Cada paso guarda dónde está cada elemento.
- Al agregar un paso se copia el anterior y solo se mueve lo que cambia.
- En cada paso un elemento puede ocultarse (una flecha, un texto, una pelota que todavía no entró).
- La app anima el recorrido entre pasos, recto o curvo. La curva se da con un punto de control que se arrastra.
- Los recorridos se distinguen por tipo: desplazamiento, saque, pase, armado y ataque.
- Controles: reproducir, pausar, paso a paso, repetir y velocidad.

**Edición:** deshacer y rehacer, duplicar, rotar, alinear a una grilla y guardado automático (unos 2 segundos después del último cambio, con aviso si otro dispositivo guardó antes).

## 5. Arquitectura

```
PC / iPad / Android / notebook
  PWA: React + TypeScript + Vite
  Cancha: Konva (react-konva)
  Copia local: IndexedDB
            |
            | HTTPS, API REST con JSON
            v
Servidor Linux
  Proxy inverso (HTTPS)
  Spring Boot
  PostgreSQL
```

**Backend:** una sola aplicación Spring Boot dividida en módulos: `usuarios`, `equipos`, `ejercicios`, `entrenamientos` y `registro`. Se usa Flyway para versionar la base de datos. No hacen falta microservicios.

**Acceso (propuesta):** se adapta la seguridad de la app Entrenamiento, con roles de administrador y coach y sin registro público. El detalle está en `REUTILIZAR_SEGURIDAD.md`.

**Despliegue:** Docker Compose, para que la app quede aislada de la que ya corre en el servidor. Las apps instalables y el modo sin conexión **requieren HTTPS**, que el servidor ya tiene con Tailscale Funnel para la app Entrenamiento. La propuesta es usar el mismo, en otro puerto. Hasta publicar, la tablet entra con `tailscale serve` desde la Mac, sin acceso desde internet.

## 6. Modelo de datos

| Entidad | Datos principales |
|---|---|
| Usuario | email, contraseña cifrada |
| Equipo | nombre, categoría, temporada, archivado |
| Jugadora | equipo, nombre, número (opcional), puesto (opcional), activa |
| Ejercicio | nombre, objetivo, descripción, nivel, duración, etiquetas, dibujo (JSON) |
| Entrenamiento | equipo, fecha, hora (opcional), objetivo (texto libre), estado (planificado, realizado, cancelado), versión |
| Bloque | entrenamiento, orden, tipo (con ejercicio o libre), título, notas, duración prevista, **copia del ejercicio**, jugadoras asignadas |
| Registro | entrenamiento (uno por entrenamiento), nota general, versión propia |
| Registro de bloque | bloque, hecho, minutos reales (opcional) |
| Registro de jugadora | registro, jugadora, asistencia (presente, ausente, tarde o sin marcar), nota (opcional) |

**Reglas importantes**

- Cada dato pertenece a un usuario, y el backend lo controla en cada consulta.
- El bloque guarda una copia del ejercicio. Si después cambia la biblioteca, el historial queda igual. El dibujo no se edita en el bloque; "Actualizar desde la biblioteca" reemplaza la copia.
- Los nombres reales se asignan en el bloque, nunca en el ejercicio de la biblioteca, y no se repiten dentro del bloque.
- Duplicar un entrenamiento copia el plan, pero no la asistencia, las notas del registro ni los tiempos reales. Si se duplica a otro equipo, se quitan los nombres asignados.
- El equipo de un entrenamiento no se cambia después de crearlo.
- El registro tiene su propio número de versión: cambiar el plan en la PC no choca con lo que se carga en la cancha.
- Con el entrenamiento realizado, el plan queda bloqueado y el registro se puede corregir. Para cambiar el plan se vuelve a planificado.
- Un equipo o una jugadora solo se borran si nunca se usaron en un entrenamiento (tampoco en la asistencia ni en las notas); si no, se archivan o se dan de baja.
- El ejercicio tiene un solo objetivo, de una lista fija (saque, recepción, armado, ataque, bloqueo, defensa, transición, juego y físico), y el nivel es inicial, intermedio o avanzado. La cantidad de jugadoras y los materiales se calculan del dibujo al guardar.
- Borrar un ejercicio es definitivo; los bloques que lo usaron conservan su copia.

**Formato del dibujo**

Las posiciones están en metros, con origen en una esquina de la cancha de 9 × 18 m: `x` va a lo ancho (0 a 9) e `y` a lo largo (0 a 18). La zona libre da valores negativos o mayores, de −3 a 12 en `x` y de −5 a 23 en `y`. Así se ven igual en cualquier pantalla y se podrían reutilizar en 3D.

```json
{
  "version": 1,
  "elementos": [
    { "id": "j1", "tipo": "jugadora", "puesto": "armadora" },
    { "id": "p1", "tipo": "pelota" },
    { "id": "c1", "tipo": "cono", "color": "naranja" }
  ],
  "pasos": [
    {
      "duracionMs": 1500,
      "posiciones": {
        "j1": { "x": 6.0, "y": 8.0 },
        "p1": { "x": 4.5, "y": 2.0 },
        "c1": { "x": 1.0, "y": 5.0 }
      }
    },
    {
      "duracionMs": 1200,
      "posiciones": {
        "p1": { "x": 6.0, "y": 8.0, "recorrido": "pase", "curva": { "x": 5.5, "y": 5.0 } },
        "c1": { "visible": false }
      }
    }
  ]
}
```

Un elemento que no aparece en un paso conserva su posición anterior. Lo mismo vale para `visible`: un elemento oculto sigue oculto hasta que otro paso lo vuelve a mostrar. `curva` es el punto de control del recorrido; sin él, el recorrido es recto.

El backend solo controla lo básico: versión 1, elementos con id único y tipo conocido, al menos un paso y un tamaño máximo. La forma de cada elemento la controla la web.

## 7. Funcionamiento sin conexión

| Acción | Sin internet |
|---|---|
| Ver los próximos entrenamientos y sus animaciones | Sí |
| Usar cronómetro y dibujo a mano | Sí |
| Cargar asistencia, notas y tiempos | Sí, se envían al volver la conexión |
| Crear o editar ejercicios y planes | No en la primera versión |

- La app descarga los entrenamientos planificados desde hoy hasta 14 días adelante, de todos los equipos, y muestra **"Listo para usar sin internet"** cuando además la app quedó guardada en el dispositivo y puede abrir sin red. Los actualiza al abrirla, al volver a ella y al recuperar la red.
- Sin red se entra sin contraseña si ya se entró antes en ese dispositivo, y solo se ven los entrenamientos descargados y el modo cancha.
- Cerrar sesión borra la copia local, también sin red. Si la sesión vence sola, la copia queda oculta hasta volver a entrar, y se borra si entra otra persona.
- También quedan disponibles sin red los realizados de hoy y los que tengan cambios sin enviar, aunque sean de días anteriores.
- Cada cambio del registro se guarda primero en el dispositivo y se envía solo al volver la red; mientras tanto se ve "Cambios sin enviar".
- Al cerrar sesión con cambios sin enviar, la app avisa que se van a perder y pide confirmar.
- Si el mismo registro se cambió en dos dispositivos, la app avisa y se elige cuál queda entero: el de ese dispositivo o el ya guardado.

## 8. Datos de las jugadoras

Se guarda solo lo necesario: nombre, número, puesto, asistencia y notas deportivas. Si hay menores, conviene usar nombre o apodo y evitar datos médicos. En modo cancha nunca se muestran las notas individuales, porque la pantalla la ven todas.

## 9. Etapas

El orden y el avance están en `CURRENT_STATE.md`. La primera versión completa termina con la app publicada en el servidor.

**Después:** balance de trabajo por objetivo, exportar a PDF, plantillas de rotaciones (5-1 y 4-2), otros coaches y vista 3D.

## 10. Por confirmar

1. ¿Cuánta memoria y disco libres tiene el servidor? Hace falta recién para publicar.

Las propuestas técnicas para acordar están en `NEXT_ACTION.md`.

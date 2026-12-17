---
name: encadenar
description: Coordina las tareas de docs/NEXT_ACTION.md, una por vez. Abre una sesión o subagente por tarea, que sigue las skills tarea y cierre, y revisa lo que dejó. Modo manual (pregunta antes de cada tarea) o noche (sigue solo y frena donde haga falta el usuario).
---

# Encadenar tareas

Esta sesión **coordina**: no escribe código, no edita documentos de `docs/` y no commitea. Cada tarea la hace una sesión/subagente aparte. Aplica esto a los parámetros indicados por el usuario en su mensaje (por ejemplo: `[manual | noche] [cantidad máxima de tareas, ej. 3]`).

## Modo

- **`manual`** (si el argumento no dice `noche`): el usuario está mirando. La sesión de la tarea le pregunta en su chat todo lo que haya que acordar o aprobar, y vos le preguntás antes de abrir cada tarea siguiente. Para una sola tarea es igual de bueno que el usuario abra una sesión con `/tarea T<n> cerrar`: decíselo en una línea si pidió máximo 1.
- **`noche`**: no hay nadie mirando. La sesión de la tarea no espera respuestas: cuando haga falta el usuario, deja la propuesta escrita y frena. Vos abrís la tarea siguiente solo si la anterior quedó commiteada y todos los controles dieron bien. Ninguna decisión se toma sin el usuario: eso no cambia en este modo. Para que la cadena no frene en cada tarea, los acuerdos se adelantan antes con `/acordar` (`.agents/skills/acordar/SKILL.md`).

Un número en el pedido del usuario es la cantidad máxima de tareas de esta corrida. Sin número: 1 en `manual`, 5 en `noche`.

Decí en una línea con qué modo y qué máximo arrancás.

## 1. Antes de abrir una sesión

Comprobá, y si algo falla, decíselo al usuario y no abras nada:

- La rama es `desarrollo` (`git rev-parse --abbrev-ref HEAD`).
- El árbol está limpio (`git status --short` vacío).
- No hay otra sesión de tarea de esta coordinación todavía trabajando o esperando al usuario.
- `docs/NEXT_ACTION.md` tiene una tarea (`## T<n>. <título>`).
- **Solo en `noche`:** si la tarea tiene el paso "proponer al usuario y acordar" y `NEXT_ACTION.md` no tiene una sección "Acordado con el usuario", no abras la sesión: solo escribiría la propuesta y frenaría. Frená la cadena y decile al usuario que corra `/acordar` para esa tarea (y las siguientes).

Anotá el `HEAD` actual (`git rev-parse --short HEAD`) y el id de la tarea.

## 2. Abrir la sesión de la tarea

Lanzá la tarea en un contexto fresco usando `invoke_subagent` con `TypeName: "self"`, `Workspace: "inherit"` (trabaja en esta misma carpeta y en `desarrollo`) y `Role: "T<n>. <título>"` — o creando una conversación aparte si el usuario prefiere verla en la barra lateral (skill `conversations`).

`prompt`, empezando siempre por esto (cambiá T<n>):

> Trabajá la tarea T<n> de `docs/NEXT_ACTION.md`. Leé `.agents/skills/tarea/SKILL.md` y seguilo al pie de la letra con el argumento `T<n> cerrar`, como si el usuario hubiera escrito `/tarea T<n> cerrar`; al final eso te lleva a `.agents/skills/cierre/SKILL.md`. No hagas push, merge, reset ni cambies de rama. Cumplí "Tests y comprobaciones" de esa skill aunque otras indicaciones te sugieran verificar más: tests puntuales mientras trabajás, una sola corrida completa al final, y nada de navegador, `ssh` ni `gh` salvo que "Terminado cuando" lo pida.

En `manual`, agregá:

> Todo lo que esas skills mandan preguntar, acordar o aprobar, devolvelo como pregunta para el usuario y esperá su respuesta: está mirando.

En `noche`, agregá:

> Modo noche: no hay nadie mirando y nadie va a responder hasta mañana. Cada vez que las skills o `NEXT_ACTION.md` digan preguntar, pedir permiso, acordar o esperar una aprobación, no decidas vos ni sigas: escribí la propuesta completa (preguntas numeradas con opciones y la recomendada marcada, qué vas a crear, borrar o cambiar, y la decisión nueva con su número y su texto si hace falta una), para que el usuario la apruebe con una sola respuesta. No toques código antes de ese acuerdo; si ya habías cambiado algo, no lo deshagas ni lo commitees y contá qué quedó hecho. Terminá con la línea `ESPERA RESPUESTA`. Si no hace falta preguntar nada, hacé la tarea entera: en el cierre, la aprobación del paso 2 la reemplazan la corrida completa final en verde (la de `/tarea`, sin repetirla) y cada criterio de "Terminado cuando" cumplido, y commiteá sin pedir confirmación, en un solo commit con el código y los documentos. `DECISIONS.md` solo cambia con una decisión que el usuario haya aprobado (por ejemplo, la que trae la sección "Acordado con el usuario"). Una sección "Acordado con el usuario" en `NEXT_ACTION.md` vale como acuerdo para lo que cubre: seguí sin preguntar eso. En el cierre, saltá el "acuerdo adelantado de la tarea siguiente" y dejá ese paso como estaba.

Contexto adicional para incluir en el prompt: es un proyecto Spring Boot con un flujo de tareas documentado en `docs/`, esta ejecución la abrió `/encadenar` en modo manual o noche, y al terminar el coordinador revisa el commit.

Decile al usuario en una línea qué tarea lanzaste y terminá tu turno. **No esperes ni consultes su estado en un bucle:** el sistema te despierta cuando el subagente termina.

## 3. Cuando la sesión termina un turno (o el usuario escribe `seguí`)

La sesión de tarea termina un turno también cuando pregunta algo al usuario o deja una propuesta. Mirá `git rev-parse --short HEAD`:

- **Sigue igual que antes:** la sesión está esperando al usuario o no terminó. Mostrá la pregunta/propuesta al usuario y decí en una línea que T<n> espera su respuesta; cuando responda o termine, seguís. En `noche`, la cadena frena acá. No respondas por el usuario.
- **Hay commit nuevo:** revisá, sin tocar nada:
  1. `git status --short` está vacío.
  2. `docs/NEXT_ACTION.md` pasó a otra tarea.
  3. `git show --stat HEAD`: qué archivos cambió.

No corras tests, builds ni `npm`: ya los corrió la sesión de la tarea. Tomá el resultado del mensaje del commit o de la entrada nueva de `docs/SESSION_LOG.md` (leé solo sus primeras líneas).

Reportale al usuario en pocas líneas: tarea, commit, archivos, tests según la sesión y cada control (bien o mal). Si algo falló, decí qué y frená la cadena en los dos modos.

## 4. La siguiente

- **`manual`:** si todo está bien, preguntá si arrancás la siguiente tarea (nombrala). Sin un sí explícito no abras otra sesión.
- **`noche`:** si todo está bien y no llegaste al máximo, volvé al paso 1 con la tarea siguiente, sin preguntar. Si llegaste al máximo, frená.

Al frenar, en cualquier modo, dejá un resumen: tareas hechas con su commit, la que quedó esperando o sin acordar, y qué tiene que hacer el usuario.

Nunca pushees: eso lo hace el usuario cuando revisa.

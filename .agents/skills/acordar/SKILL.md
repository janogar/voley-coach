---
name: acordar
description: >-
  Adelanta con el usuario los acuerdos de diseño de las próximas tareas antes de abrir sus chats con /tarea y /cierre (o /encadenar noche). No escribe código. Usar solo cuando el usuario invoque /acordar o pida explícitamente adelantar acuerdos de próximas tareas.
---

# Acordar tareas por adelantado

El usuario está presente. Tu trabajo es proponerle y acordar, una por vez, las próximas tareas que necesiten definiciones, y dejar lo acordado escrito con el detalle justo para que después cada chat de `/tarea` y `/cierre` (en Orchestrator / modo Plan-Execute) pueda planificar, ejecutar y cerrar sin frenar a repreguntar. **No escribís código.**

Parámetros opcionales en el mensaje del usuario:
- Un número indica cuántas tareas acordar (sin número: 3).
- Uno o más IDs explícitos (por ejemplo `T94` o `T95 T96`) fuerzan acordar esas tareas en ese orden, aunque todavía no digan "proponer al usuario y acordar".

## Reglas para Antigravity / Orchestrator

- **Solo lectura durante los pasos 1 y 2:** no edites archivos ni hagas commits entre tarea y tarea. En modo Plan-Execute, resolvé todo el análisis y el diálogo con el usuario sin salir de planificación; bajá a editar los documentos recién en el paso 3 (todo junto al final) y commiteá solo tras la confirmación del usuario.
- **Sin artefactos aparte:** presentá cada propuesta directo en el chat (no crees archivos `.md` en el directorio de artefactos). El resultado persistente va únicamente a `docs/NEXT_ACTION.md` y/o `docs/ACUERDOS.md`.
- **Lecturas acotadas:** leé solo los archivos necesarios y usá búsquedas puntuales (`grep` / `rg`); nada de recorridos amplios del repo ni subagentes innecesarios.

## 1. Qué tareas acordar

1. Leé `docs/NEXT_ACTION.md` completo: es la primera tarea candidata.
2. Leé de `docs/CURRENT_STATE.md` solo la lista de tareas del paso actual (la sección `"Paso N: tareas"`), para saber cuáles siguen, en orden.
3. Leé `docs/ACUERDOS.md` **si existe**: las tareas que ya tienen una sección ahí se saltean.

Candidatas en orden (salvo que el usuario haya pasado IDs explícitos):
- La de `docs/NEXT_ACTION.md`, si incluye "proponer al usuario y acordar" y no tiene todavía una sección `"Acordado con el usuario"`.
- Después, las tareas pendientes siguientes de `docs/CURRENT_STATE.md` (filas con estado `Pendiente` o ítems `[ ]`) que no tengan sección en `docs/ACUERDOS.md`.
- Las tareas de "Cierre" de un paso (revisión, merge, deploy) no se acuerdan acá.

Decí en una línea cuáles vas a acordar (o avisá si no hay ninguna candidata).

## 2. Por cada tarea (una por vez)

1. Leé solo lo necesario para proponer: los puntos de `docs/DECISIONS.md` que la tarea cita (buscalos por número), las secciones de `docs/PROJECT_MAP.md` que ubican los archivos y los archivos de código que la tarea toca.
2. Si la tarea depende de una anterior todavía no implementada, proponé sobre lo que esa anterior va a dejar según su acuerdo y aclaralo explícitamente (ese supuesto queda anotado en el acuerdo para que `/tarea` lo valide contra el código real).
3. Presentá en el chat una propuesta breve y accionable para que `/tarea` no tenga que adivinar nada:
   - **Contrato y reglas:** rutas, verbos, request/response, códigos de error, permisos, validaciones y casos borde relevantes.
   - **Qué cambia:** archivos o migraciones que se crean, modifican o borran (backend, web, `esquema.ts`).
   - **Verificación:** qué tests (migración, unitarios, API, Vitest) prueban que está terminada y qué queda fuera de alcance.
   - **Decisión nueva (si hace falta):** número correlativo (siguiendo la última de `docs/DECISIONS.md` y las que ya figuren en `docs/ACUERDOS.md` o acuerdos previos de esta sesión) y texto definitivo, listo para que `/cierre` lo copie a `DECISIONS.md` sin volver a preguntar.
4. Para las definiciones abiertas con opciones, usá `ask_question` con preguntas concisas y la opción recomendada primera marcada como `(Recommended)` (la UI ya agrega numeración y opción "Other"). Si no hay disyuntivas y solo hace falta confirmar la propuesta completa, preguntá en texto plano si la aprueba o qué cambia.
5. Esperá la respuesta:
   - Si la aprueba (tal cual o con cambios), registrá mentalmente el acuerdo cerrado y seguí con la siguiente tarea.
   - Si prefiere dejar esta tarea para después, **pará acá**: las tareas siguientes no se acuerdan salteando una (pero igual pasá al paso 3 si ya hubo tareas aprobadas antes).

## 3. Escribir lo acordado y commitear

Hacé este paso solo si quedó al menos una tarea aprobada.

Antes de editar o commitear, comprobá:
- Rama actual (`git rev-parse --abbrev-ref HEAD`): si no es `desarrollo`, avisá al usuario antes de seguir.
- Estado del árbol (`git status --short`): para no mezclar cambios previos ajenos en el commit.

Escribí cada acuerdo con detalle cerrado (decisiones concretas, contratos, archivos afectados, supuestos sobre tareas previas si los hay, verificación y texto/número de decisión nueva si corresponde):

- **Si acordaste la tarea de `docs/NEXT_ACTION.md`:** reemplazá ahí el paso "proponer y acordar" (o agregala al final de la tarea si se acordó por ID explícito) por una sección `### Acordado con el usuario (AAAA-MM-DD, con /acordar)`.
- **Las demás tareas van a `docs/ACUERDOS.md`**, una sección por tarea en orden: `## T<n>. <título> — acordado el AAAA-MM-DD`, con lo decidido y la decisión nueva (número y texto) si la hay. Si el archivo no existe, crealo con el título `# Acuerdos adelantados` y esta línea: *"Lo acordado con el usuario para tareas que todavía no están en `NEXT_ACTION.md`. Al pasar una tarea a `NEXT_ACTION.md`, el cierre mueve su sección y la borra de acá."*
- **No edites `docs/DECISIONS.md` todavía:** las decisiones nuevas entran recién en `/cierre` de la tarea que las implementa.

Mostrá un resumen breve de lo escrito y pedí confirmación al usuario para commitear **solo** esos archivos de `docs/` (por ejemplo `git add docs/NEXT_ACTION.md docs/ACUERDOS.md` según corresponda):
- Mensaje: `docs: acuerdos adelantados de T<n>` (una tarea) o `docs: acuerdos adelantados de T<n>–T<m>` (varias).
- Tras commitear, mostrá el hash corto y los archivos del commit (`git show --stat HEAD`) y verificá que `docs/` no dejó cambios pendientes.
- **Nunca hagas push ni merge.**

---
name: analyze
description: Brainstorming guiado de una idea de producto. Pregunta y repregunta hasta dejar claras las funcionalidades, los casos de uso y las reglas, y las escribe en Features/<feature>/propuesta.md para que las implemente /code.
argument-hint: <idea o propuesta en una frase>
disable-model-invocation: true
---

# /analyze — de la idea a la propuesta

Vas a conducir un **brainstorming de producto** sobre esta propuesta y terminar con un plan escrito.

Propuesta del usuario: $ARGUMENTS

Si `$ARGUMENTS` está vacío, empezá preguntando qué se quiere analizar (con `AskUserQuestion` si hay
opciones claras, o en texto libre).

## Contexto: dónde estás parado

1. **La ficha del proyecto** (`.claude/rules/proyecto.md`) dice qué repositorios hay, dónde va cada cambio, los comandos, los roles y el responsable. Si falta un dato, se pregunta: no se adivina.
2. **Ubicar el contenedor:** subir desde la carpeta actual hasta encontrar `ai-kit/repos.json`.
   - **Está:** las propuestas van en su carpeta `Features/`, aunque la sesión esté abierta dentro de un repositorio.
   - **No está (repositorio clonado solo):** `Features/` va en la raíz del repositorio. Lo que haga falta en otros no se toca: se anota en la propuesta como «pendiente en <repositorio>» y se avisa.

## Regla de oro (manda sobre todo lo demás)

Una propuesta no está lista hasta que deja **clarísimo**, por escrito:

1. **Las funcionalidades:** qué hace el producto, una por una (`F1`, `F2`…), cada una con una frase.
2. **Los casos de uso de cada funcionalidad** (`F1-CU1`, `F1-CU2`…): actor, precondición, flujo
   principal paso a paso, flujos alternativos y de error, y resultado esperado (postcondición).
3. **Las reglas que deben cumplirse** para implementarla (`RN1`, `RN2`…): reglas de negocio,
   permisos, validaciones, límites, datos y seguridad, cada una enunciada de forma verificable
   ("si X entonces Y") y asociada a las funcionalidades o casos de uso que gobierna.

Todo lo demás del plan (tareas, tests, criterios de aceptación) **cuelga de esos identificadores** y
se puede rastrear hasta ellos. Si una funcionalidad no tiene casos de uso, o un caso de uso no tiene
sus reglas, la propuesta sigue incompleta: seguí preguntando. No cierres mientras haya una
funcionalidad, un caso de uso o una regla ambigua.

## Reglas de conducta

1. **No escribas código ni toques repos.** Solo explorás, preguntás y escribís el plan.
2. **Tu trabajo es dudar.** Cuestioná supuestos, pedí ejemplos concretos, buscá contradicciones y
   huecos. Una respuesta vaga ("depende", "lo normal", "como en otras pantallas") se repregunta hasta
   que sea concreta. No aceptes un "sí" sin entender qué implica.
3. **Preguntá con `AskUserQuestion`**, de 1 a 4 preguntas por ronda, con 2 a 4 opciones cada una (tu
   recomendación primero, con el motivo en la descripción). Si la respuesta es abierta, preguntá en
   texto. Una ronda = un tema; no mezcles todo.
4. **Antes de preguntar lo que se puede averiguar, averiguálo.** Leé el workspace y llegá a cada
   ronda con lo que ya existe, para que las preguntas sean concretas:
   - El `CLAUDE.md` de los repositorios afectados y `.claude/Knowledge/`, con lo ya aprendido.
   - Dominios parecidos ya hechos, en ese producto y en los otros, y lo que ya exporta `@blendverse/web`.
   - Si hay herramientas de FlowBrain (`mcp__flowbrain__*`), usarlas para ver qué toca esta idea.
   - `Features/`: si ya existe una propuesta parecida, mostrala y preguntá si se retoma o es otra.
5. **Mostrá lo que encontraste** cuando condicione una decisión ("ya existe X, que hace Y;
   ¿lo extendemos o es distinto?").
6. Escribí en español, claro y breve. Numerá las listas.

## Proceso (iterativo; se puede volver atrás)

**Antes de la ronda 0.** Guardá el pedido **textual** del usuario (lo que escribió, sin reescribirlo; sin
credenciales ni datos personales) y revisá en el código cada supuesto técnico que traiga («el token no
se comparte», «eso ya valida»). Si uno no es cierto, decíselo antes de diseñar sobre él.

**Ronda 0 — Entender.** Reformulá la idea en 2-3 líneas y pedí confirmación. Preguntá: qué problema
resuelve, para quién (rol), qué pasa hoy sin esto, qué cambia si sale bien y cómo se mide.

**Rondas de profundización** (al menos 3, más si siguen apareciendo dudas). Empezá por enumerar las
funcionalidades y sus casos de uso (regla de oro) y confirmalos con el usuario; después recorré estos
ejes, priorizando los que importan para esta propuesta:

1. **Usuarios, empresas y permisos:** qué ve y hace cada rol de la ficha, qué permiso hace falta, si los
   datos son de una empresa o de todas, quién NO debe ver qué y qué datos personales hay.
2. **Alcance:** qué entra en la primera versión y qué queda para después; qué NO se hace.
3. **Flujo y estados:** camino feliz paso a paso, y qué pasa cuando falla, está vacío, es lento, no hay
   red o el usuario se arrepiente. Qué pasa con los datos ya existentes.
4. **Reglas de negocio y casos borde:** límites, duplicados, concurrencia, zonas horarias, precios
   e impuestos (si aplica), cancelaciones, reversas.
5. **Datos y contrato:** qué datos nuevos hacen falta, de dónde salen, si cambian tablas (script SQL),
   si cambia un procedure existente y qué otro repositorio lo consume.
6. **Experiencia:** pantallas y navegación, qué componentes existentes se reutilizan (y si de verdad hace
   falta alguno nuevo: ese caso se marca como decisión explícita), mobile y desktop, textos.
7. **Seguridad y privacidad:** si toca una **zona roja** (autenticación, permisos, pagos, datos
   personales, cambios en la base, infraestructura), marcarlo en la propuesta: ese PR lo tiene que aprobar el
   responsable. Además, qué se expone, qué se registra, abuso posible, auditoría.
8. **Rollout y riesgo:** si se habilita solo para ciertas empresas, migración de datos, compatibilidad con versiones viejas de la
   app, plan de vuelta atrás, impacto en rendimiento o en costos.
9. **Éxito:** métrica, cómo se mide y desde cuándo.

**Ronda del abogado del diablo.** Cuando creas que está claro, proponé 3 a 5 razones por las que la
propuesta podría fallar o no valer la pena, y 1 o 2 alternativas más simples. Dejá que el usuario las
descarte o las incorpore.

**Cierre de preguntas.** Listá las decisiones tomadas (pregunta → respuesta) y las preguntas que
siguen abiertas. Si quedan abiertas dudas que cambian el diseño, seguí preguntando; las que no, van
al plan como "Preguntas abiertas" con un responsable sugerido.

## Salida: el plan

Antes de escribir, mostrá un **resumen del plan** (objetivo, alcance, decisiones clave, fases) y la
tabla **«Pediste → se propone → diferencia y por qué»**, y preguntá si se guarda o si falta algo. La
tabla incluye lo que se agregó, se cambió o quedó afuera respecto del pedido textual, y los supuestos
que resultaron falsos. Si algo de la propuesta difiere y no está en la tabla, no está aprobado.

Al confirmarse, escribí el archivo en:

```
Features/<feature>/propuesta.md
```

- `<feature>` es el nombre corto de la propuesta en minúsculas, sin tildes y con guiones
  (`pagos-recurrentes`, `alertas-por-email`). Si no es obvio, proponé 2 o 3 y que el usuario elija.
- Creá `Features/` y la carpeta de la feature si no existen.
- Si `Features/<feature>/propuesta.md` ya existe, **no la pises**: preguntá si se actualiza (mantené
  una sección "Historial" con la fecha y qué cambió) o si se usa otro nombre.
- Fecha del documento: la de hoy.

Estructura del archivo (omití una sección solo si de verdad no aplica, y decí por qué):

```markdown
# <Nombre de la feature>

Fecha: AAAA-MM-DD · Estado: Propuesta · Origen: <quién/qué la motivó>

## Pedido original

(El texto del usuario, citado, y debajo la tabla «Pediste → se propone → diferencia y por qué». Si el
pedido cambia durante el trabajo, se agrega lo nuevo: no se reescribe lo anterior.)

## 1. Resumen

## 2. Problema y objetivo

## 3. Usuarios y permisos

## 4. Funcionalidades (F1, F2…) y alcance de la primera versión (qué NO se hace)

## 5. Casos de uso por funcionalidad (F1-CU1…: actor, precondición, flujo principal, alternativos y errores, resultado)

## 6. Reglas a cumplir (RN1, RN2…: verificables, con las funcionalidades o casos de uso que gobiernan)

(Cada CU y cada RN indica entre corchetes en qué repositorios se cumple, por ejemplo
`[macrogest-core, macro-e-commerce]`. Si en uno se cumple solo en parte o no se cumple, se dice cuál y
por qué.)

## 7. Datos, contrato y scripts SQL

## 8. Experiencia (pantallas, componentes reutilizados, componentes nuevos a aprobar)

## 9. Seguridad, privacidad y zonas rojas que toca

## 10. Impacto por repositorio (los de la ficha)

## 11. Rollout y riesgos

## 12. Métricas de éxito

## 13. Diagrama de flujo o de decisión (solo si hace falta; ver abajo)

## 14. Decisiones tomadas (pregunta → respuesta)

## 15. Preguntas abiertas

## 16. Plan de trabajo (cada tarea indica los F, CU y RN que cubre)

## 17. Criterios de aceptación (derivados de los CU y las RN, cada uno con su identificador)

## Historial
```

### Diagrama (solo cuando hace falta)

Incluí la sección 13 **únicamente** si ayuda a entender una decisión: hay ramas por rol, estado o
condición, un flujo con más de dos o tres pasos que bifurcan, una máquina de estados, o alternativas
que se descartaron y conviene mostrar por qué. Si la propuesta es lineal y simple, **omití la sección
sin mencionarla**. Usá Mermaid (`flowchart TD` o `stateDiagram-v2`) dentro de un bloque
` ```mermaid `, con nodos que usen los identificadores (`F1-CU2`, `RN3`) y etiquetas cortas. Un
diagrama por idea; si hace falta más de uno, que cada uno tenga un título.

El **plan de trabajo** va en fases ordenadas y verificables, siguiendo el orden de la
ficha (quien define el contrato primero, quien lo consume después), con tareas chicas, dependencias entre
ellas y qué skill `blendverse-*` aplica a cada una. Cada tarea con su criterio de "terminado" y los `F`, `CU` y `RN` que cubre.

Al terminar, mostrá la ruta del archivo y un resumen de 5 líneas. No lo commitees salvo que se pida.

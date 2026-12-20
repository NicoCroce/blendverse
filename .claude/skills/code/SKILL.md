---
name: code
description: Lleva una propuesta de Features/ (o un pedido suelto, que primero desafía) hasta el PR, el merge y el deploy. Implementa con el flujo blendverse, prueba de verdad, controla zonas rojas y pasa por un revisor independiente. Cada paso que afecta a otros pide un sí.
argument-hint: <feature | ruta a propuesta.md | pedido libre>
disable-model-invocation: true
---

# /code — de la propuesta a producción

Entrada: $ARGUMENTS

`/blendverse` desarrolla dentro de un repositorio y termina en código revisado, sin commit. `/code` lo envuelve: prepara la propuesta, usa ese flujo para implementar y sigue con la prueba real, el PR, el merge y el deploy.

## Contexto: dónde estás parado

1. **La ficha del proyecto** (`.claude/rules/proyecto.md`) dice qué repositorios hay, dónde va cada cambio, los comandos, los roles y el responsable. Si falta un dato, se pregunta: no se adivina.
2. **Ubicar el contenedor:** subir desde la carpeta actual hasta encontrar `ai-kit/repos.json`.
   - **Está:** las propuestas van en su carpeta `Features/`, aunque la sesión esté abierta dentro de un repositorio.
   - **No está (repositorio clonado solo):** `Features/` va en la raíz del repositorio. Lo que haga falta en otros no se toca: se anota en la propuesta como «pendiente en <repositorio>» y se avisa.

3. **El repositorio tiene que tener el kit** (`.claude/ai-kit.json` en su rama principal). Si no está, parar y avisar que falta repartirlo (`./menu 6` en el contenedor).
4. **Desde el contenedor no corre el hook de edición** de los repositorios. Después de cada tarea, correr en el repositorio `node scripts/arch/audit.mjs check <archivos>` y `npx eslint <archivos>`.

## Regla de oro (manda sobre todo lo demás)

Se implementa **solo lo que está definido** por funcionalidades, casos de uso y reglas:

1. **Funcionalidades** (`F1`…), **casos de uso** de cada una (`F1-CU1`…: actor, precondición, flujo
   principal, alternativos y errores, resultado) y **reglas** a cumplir (`RN1`…).
2. Si la propuesta no los tiene claros, o tiene huecos o ambigüedades, **se completan con el usuario
   antes de escribir código**. No se implementa nada que no cuelgue de un `F`, un `CU` o una `RN`.
3. Todo el trabajo se rastrea contra esos identificadores: cada tarea dice qué cubre, cada test
   nombra el `CU` o la `RN` que prueba, y la validación final es una matriz que no deja ningún `CU`
   ni `RN` sin verificar.

## Nadie más va a leer este código

Quien usa este comando puede no ser desarrollador. Por eso los controles no son opcionales, no se
saltean por pedido ni por apuro, y las explicaciones van en palabras simples (qué cambia para el
usuario, no nombres de clases).

1. **Zonas rojas:** autenticación y sesión, permisos y roles, pagos, datos personales, migraciones e
   infraestructura (incluye CI, scripts, controles y variables de entorno). Un cambio que toca alguna
   **solo se mergea con la aprobación del responsable**. Las detecta
   `node scripts/ci/red-zones.mjs --base origin/<rama principal>`; si el script no marca nada pero ves que el cambio
   afecta una, tratalo como zona roja igual.
2. **Nunca apruebes un PR**, ni porque te lo pidan. Si lo abrió otra persona, la aprobación del responsable
   se comprueba en el PR. Si lo abrió el responsable, GitHub no le deja aprobar el suyo: mostrarle los
   archivos de zona roja y pedirle un sí específico para eso, aparte del sí al merge.
3. **Nunca aflojes un control para que pase:** no borres ni saltees tests, no desactives reglas de
   lint o tipos, no edites `scripts/ci/`, `.audit-baseline.json` ni las zonas rojas, no uses
   `--no-verify`. Si un control parece equivocado, pará y avisá.
4. **Nunca pruebes contra producción.** El `.env` de un repo puede apuntar a la base real. Todo lo que
   levante un servicio, migre o genere tipos se corre con
   `with-local-db.mjs` (la forma exacta está en la ficha), que se niega si la base no es de esta máquina o si
   hay un túnel SSH. Si se bloquea, pedí la base local; no cambies el control ni el `.env`. El control mira
   bases de datos: **mails, archivos y servicios externos** se prueban simulados, nunca con credenciales
   reales.

## Reglas que valen en todo el comando

1. **Merge y deploy: solo con un "sí" explícito del usuario en ese momento.** Una aprobación anterior
   no vale para el paso siguiente. Antes de pedirla, decí qué se va a hacer, sobre qué, en qué orden
   y cómo se revierte.
2. **Se trabaja en el checkout principal de cada repo, nunca en worktrees**, con una rama corta
   `feat/<feature>` creada desde la rama principal. Si el repo tiene cambios sin
   commitear, **preguntá antes de tocar nada**.
3. **Usar siempre las skills y reglas del repo** y su `CLAUDE.md`. Reutilizar lo que ya exportan
   `@blendverse/web` y `@app/Application`; si hace falta un componente compartido nuevo, **preguntar antes**.
4. **No inventar contratos ni decisiones.** Si algo no está en la propuesta ni en el código, se
   pregunta (`AskUserQuestion`). Si la propuesta se contradice con el código real, se avisa.
5. **Nunca** commitear secretos, `.env`, datos personales ni credenciales; **nunca** poner firma ni
   atribución de Claude en commits o PRs; **nunca** escribir en bases de producción (de producción
   solo se lee el schema si hace falta).
6. Mantené una lista de tareas visible y actualizada. Reportá con evidencia: nada de "debería
   funcionar"; si algo no se pudo verificar, decilo.
7. Respondé en español, breve. Listas numeradas.

## Fase 0 — Preparación

**0.1 Detectar el modo de entrada**

1. **Hay propuesta:** `$ARGUMENTS` es el nombre o la ruta de `Features/<feature>/propuesta.md`
   (existe) → pasar a 0.3.
2. **Producto nuevo:** pide una aplicación que no existe en ningún repositorio → 0.4.
3. **Prompt libre:** `$ARGUMENTS` es una descripción y no hay propuesta → 0.2.
4. **Vacío:** listar `Features/` y preguntar cuál; si no hay ninguna o prefiere otra cosa, preguntar qué
   quiere hacer y seguir como prompt libre.

**0.2 Prompt libre: desafiar el pedido (modo liviano)**

1. **Estimar el tamaño** explorando el código (funcionalidades parecidas, componentes y módulos):
   - **Chico** (un ajuste, un texto, un bug acotado, sin datos ni permisos nuevos **y sin tocar una zona
     roja**): no se analiza y se valida por el **camino corto** de la Fase 2.
     Confirmar en una línea qué se va a hacer, escribir una **propuesta mínima** y seguir.
   - **Mediano:** análisis liviano (abajo).
   - **Grande o ambiguo** (varias pantallas, datos nuevos, pagos, permisos, varias funcionalidades):
     recomendar el `/analyze` completo y preguntar si se hace antes o se sigue en liviano.
2. **Análisis liviano:** una sola ronda de 3 o 4 preguntas con `AskUserQuestion`, solo sobre lo que más
   cambia el diseño (quién lo usa y con qué permisos, alcance, casos borde, datos y contrato, qué se
   reutiliza), con tu recomendación primero. Después, 2 o 3 razones por las que podría fallar y una
   alternativa más simple. Se **desafía** la propuesta, pero no se bloquea: si el usuario responde
   «dale», se sigue. Si dice **«sin analizar»**, se saltan las preguntas y se escribe la propuesta mínima, anotando que
   no hubo análisis (los controles que corresponden a su tamaño en las Fases 2 y 3 no se saltean nunca).
3. **Escribir una propuesta liviana** en `Features/<feature>/propuesta.md` (nombre corto en minúsculas,
   sin tildes y con guiones; no pisar una existente) con la plantilla de `.claude/skills/analyze/SKILL.md` pero breve:
   «Estado: propuesta liviana», funcionalidades, casos de uso, reglas, decisiones, criterios de
   aceptación y un plan corto. Mostrar el resumen y pedir el OK antes de seguir.
4. **Toda propuesta**, también la mínima, lleva la sección «Pedido original» (texto del usuario y
   diferencias) y en cada `CU` y `RN` los repositorios donde se cumple. La mínima es eso, los `CU` y
   `RN` indispensables y los criterios de aceptación, en pocas líneas: el revisor y el cierre la
   necesitan.

**0.3 Preparar la implementación**

1. **Leer la propuesta entera** y extraer funcionalidades, casos de uso, reglas, criterios de
   aceptación, plan, impacto por repositorio, preguntas abiertas y decisiones. Verificar la regla de
   oro: si falta algo, completarlo ahora con el usuario (y anotarlo en la propuesta). Si no tiene
   «Pedido original» o no dice en qué repositorio va cada `CU` y `RN`, preguntarlo y agregarlo: el
   pedido textual no se inventa. Resolver las preguntas abiertas que bloquean.
2. **Leer** el `CLAUDE.md` y las skills de cada repo afectado, y la feature de referencia que citan.
3. **Estado de los repos afectados:** rama actual, cambios sin commitear, y que la rama
   principal esté al día (`git fetch`; `pull --ff-only`). Crear la rama `feat/<feature>` en cada uno y correr
   `pnpm install` con el Node de `.nvmrc`.
4. **Avisar las zonas rojas desde el principio:** según la propuesta, decir cuáles se van a tocar y que
   ese PR va a necesitar la aprobación del responsable. Si se puede separar, proponer un PR chico para la parte
   roja y otro para el resto.
5. **Presentar el plan de ejecución:** tareas en el orden de la ficha (quien define el contrato primero), con los `F`, `CU` y `RN`
   que cubre cada una, la skill que aplica y cómo se va a probar. Pedir el OK antes de escribir código. En un
   repositorio blendverse es la misma aprobación de su fase 3: se pide una sola vez, con su plan de estructura.

**0.4 Producto nuevo**

1. Antes de crear nada, buscar si ya existe algo que lo resuelva o si corresponde dentro de un producto
   existente: es lo primero que se propone si el dato o el usuario ya viven ahí.
2. Si va aparte, hacer el `/analyze` completo y pedir el OK del responsable: un producto nuevo es zona roja.
3. Desde el contenedor: `node ai-kit/scripts/nuevo-producto.mjs <nombre>`. Lo crea desde `blendverse`, con
   historia en común. Sin el contenedor no se crea a mano: avisar.
4. Seguir con 0.3. El repositorio en GitHub, su protección y el servidor los crea el responsable
   (`ai-kit/docs/proteger-repo.md`).

## Fase 1 — Implementar (por repositorio, en el orden de la ficha)

1. **Repositorio con arquitectura blendverse:** leer `.claude/skills/blendverse/SKILL.md` y seguir sus fases 2 a 6 con la propuesta como evaluación funcional ya hecha (no se repite la fase 1). Su plan de estructura, sus workers, su QA y sus límites valen tal cual. Si el pedido es chico, vale también su vía rápida (fase 0), sin `blendverse-reviewer` si va por el camino corto. Diferencias:
   - En la tabla del plan, cada fila indica los `CU` y las `RN` que cubre.
   - Se commitea por tarea, en la rama `feat/<feature>`, cuando sus tests pasan y **después** de revisar su diff.
   - A `blendverse-reviewer` se le pasa el rango `git diff origin/<rama principal>...HEAD`: con todo commiteado, `git diff` a secas sale vacío.
   - El límite del 80 % del tamaño es para archivos nuevos. Uno existente se divide solo si el cambio lo pasa del máximo.
   - Un desvío que ya estaba en el código se informa; no se corrige sin pedido.
2. **Otro repositorio:** seguir su `CLAUDE.md` o README y el código existente más parecido.
3. **Código y tests juntos.** Cada test nombra el `CU` o la `RN` que prueba y cubre el flujo principal, los alternativos y los errores.
4. **Cambio de tablas:** un script en `scripts/sql/` (skill `blendverse-sql`). No se corre contra una base real.
5. Commits con Conventional Commits, asunto en minúsculas, sin atribución de IA y nunca con `--no-verify`.
6. Si aparece algo que contradice la propuesta o queda fuera de alcance, no se resuelve en silencio: se anota y se consulta.

**Al terminar la Fase 1 de un trabajo mediano o grande**, dejar en la propuesta lo que la validación
necesita (ramas y commits por repo, tareas hechas, decisiones, cómo levantar el entorno, pendientes) y
proponer seguir la Fase 2 en una **sesión nueva** con `/code <feature>`: arrastrar toda la conversación
encarece y demora cada paso. Si el usuario prefiere seguir en la misma, se sigue. Al retomar una
propuesta ya implementada, se verifica el estado real de las ramas y se arranca en la Fase 2, sin
repetir lo hecho.

## Fase 2 — Validar de punta a punta

**Camino corto** (cambio chico, 1 o 2 archivos de código más sus tests, sin datos, permisos ni
contratos nuevos, y sin zona roja según `red-zones.mjs` y tu propio criterio): solo los puntos 1 y 2, la
prueba real de lo que cambió (4 o 5) y el revisor (9). Sin auditorías aparte ni matriz completa: alcanza
una línea por `CU` o `RN` tocado. Acá el revisor se lanza con `model: sonnet` y
reemplaza a `blendverse-reviewer`: es una sola revisión, no dos. Ante la duda, o si toca una zona roja,
va el camino completo.

**Quién prueba (puntos 4 y 5):** vos levantás el entorno y escribís la lista de pasos; la ejecuta el agente
`probador` (Haiku), así las capturas y respuestas no se acumulan en esta conversación.

- Sin base local armada no hay prueba del server: pedírsela al responsable (ver la ficha), no simular un «OK».
- Pasarle las URLs locales, dónde está el usuario de prueba y los pasos numerados. Cada paso lleva una
  acción concreta, el resultado esperado exacto y el `CU` o la `RN` que cubre. «Probar que ande» no es un paso.
- Un solo `probador` a la vez en el navegador. Si son 1 o 2 pasos, hacelos vos: no vale el arranque.
- Controlar que estén todos los pasos y que cada `OK` traiga evidencia. Un `OK` sin evidencia cuenta como no
  verificado. Toda `FALLA` o `DUDA` la mirás vos, y corregís vos.
- En zona roja (permisos, datos de otra empresa o usuario, pagos), repetí vos al menos un caso denegado.
- Los comandos (tests, lint, tipos, controles) los corrés vos directo, sin subagente.

Cada punto se ejecuta de verdad y se reporta con su resultado:

1. **Chequeo completo de cada repo tocado**, con los comandos de la ficha. Corregir hasta que no haya ninguna falla que no esté
   también en la rama principal. Si tras 3
   intentos un fallo persiste, **parar y reportar** el error completo.
2. **Controles, antes de subir:** `node scripts/ci/audit-deps.mjs` y `node scripts/ci/red-zones.mjs`, los dos con
   `--base origin/<rama principal>`, y, si
   el flujo tiene test en `e2e/`, ese test. Si el flujo nuevo es crítico, sumarle uno. Si no hay `.audit-baseline.json`, los avisos que ya están en la
   rama principal no cuentan: se informan. Una dependencia nueva se justifica y se aprueba antes de instalarla.
3. **Scripts SQL:** correrlos dos veces contra la base **local** para comprobar que son idempotentes, y
   verificar que la versión que hoy está en producción sigue andando con el esquema nuevo.
4. **Prueba real del servicio** (si lo hay): levantarlo en local con `with-local-db.mjs` y llamar a lo nuevo (caso feliz,
   errores, permisos denegados, datos de otra empresa) con datos de prueba. Verificar el
   contrato contra la propuesta y contra su documentación.
5. **Prueba real de la interfaz** (si la hay): levantar la app, apuntada al servicio local o a test (herramientas de vista previa / navegador), recorrer
   el flujo completo con la sesión de prueba, en mobile y en desktop; comprobar los cuatro estados
   (carga, vacío, error, datos), la consola sin errores y las requests de red. Capturas como evidencia.
   Si falta una credencial o dato de prueba, **pedirlo al usuario**; no uses credenciales reales.
6. **Auditorías propias:** `blendverse-seguridad` y `owasp-security` sobre el diff, y `web-design-review` para
   la interfaz. Corregir y
   volver a correr los chequeos.
7. **Docs y aprendizajes:** actualizar el README o `CLAUDE.md` que cambie, registrar lo aprendido en
   `.claude/Knowledge/` y actualizar la propuesta (estado, decisiones y fecha en "Historial").
8. **Matriz de trazabilidad:** una tabla con **cada** `CU` y **cada** `RN` (y los criterios de
   aceptación derivados), cómo se verificó (test, prueba real, captura) y el resultado (OK, falla, no
   verificado y por qué). Ningún `CU` ni `RN` puede quedar fuera de la tabla.

9. **Revisor independiente (obligatorio, al final):** con todo commiteado, lanzar el agente
   `revisor-independiente` en cada repo tocado (si no está disponible, un subagente nuevo, nunca un
   fork de esta conversación, con las instrucciones de `.claude/agents/revisor-independiente.md`).
   Pasarle **solo** la ruta del repo, la rama base y la ruta de la propuesta: ni tu resumen ni tus
   conclusiones.
   - **La primera revisión es siempre completa**, sobre todo el diff contra la base.
   - **Modelo:** el del agente (Opus, esfuerzo medio). Con `model: sonnet` solo en el camino corto; si al
     revisar aparece una zona roja o el cambio deja de ser chico, se lanza el de Opus. Nunca Haiku.
   - **BLOQUEADO:** corregir **todos** los bloqueantes juntos, repetir los chequeos y pedirle al **mismo
     revisor** (`SendMessage`) que verifique solo el arreglo: pasarle el commit que revisó y el nuevo, sin
     tus conclusiones. Si ya no está disponible, uno nuevo con esos dos commits y el veredicto anterior
     textual. Si un hallazgo es falso, demostrarlo en el código y anotarlo en el PR; no se
     descarta en silencio.
   - **Cambio de código posterior al veredicto:** lo invalida, y se revisa igual, acotado a ese cambio.
   - **Se repite la revisión completa** solo si el cambio desde la última revisión agrega una funcionalidad
     o un endpoint, toca una zona roja que esa revisión no cubrió, o supera unas 200 líneas sin contar tests.
   - **Sin cambio de código no hay revisor:** una decisión del usuario, la propuesta, la documentación o la
     descripción del PR no lanzan otra ronda. Si la decisión resuelve un bloqueante sin tocar código, se
     anota en la propuesta y en el PR como «aceptado por <quién>», y el veredicto vale como APROBADO con
     esa excepción. En zona roja, solo puede aceptarlo el responsable.
   - **Tope: 3 rondas por PR**, contando todas, completas o acotadas, aprobadas o no. Si hace falta una
     cuarta, parar y pasarle el caso al responsable, que decide si se sigue.

## Fase 3 — PR y merge

1. **Informe:** qué se hizo por repo, resultado de cada validación, matriz de trazabilidad, veredicto
   del revisor, zonas rojas, riesgos y lo que quedó sin verificar. Si algo falló o un `CU` o una `RN`
   quedó sin verificar, **no se propone el merge**: se dice qué falta y se pregunta cómo seguir.
2. **Subir y abrir los PRs** (preguntar antes): push de las ramas y un PR por repo, con `gh`. La descripción es la **constancia** de la corrida:
   - quién lo pidió (`git config user.name`) y la propuesta, copiada o resumida: vive en el contenedor y no todos la pueden abrir;
   - funcionalidades, `CU` y `RN`, con la matriz de trazabilidad;
   - cómo se probó, con las capturas que ayuden (sin datos personales);
   - veredicto del revisor independiente, con el commit revisado y los hallazgos resueltos;
   - zonas rojas, riesgos, cómo se revierte y el orden de merge.
3. **CI:** si el repositorio tiene, esperar el resultado sobre el último commit y corregir hasta que quede en
   verde. Si no tiene, pegar en el PR la salida de los controles corridos en local sobre ese commit.
4. **Zona roja:** si falta la aprobación del responsable, pasar el enlace del PR y **terminar acá**. Al retomar,
   comprobar que es posterior al último commit.
5. **Proponer el merge** (preguntar de nuevo) solo con: controles en verde, revisor en APROBADO sobre el último
   commit con cambios de código y, si corresponde, la aprobación del responsable. Orden: el de la ficha. Un PR que trae la base
   blendverse va con merge commit, nunca con squash. Después: volver el checkout a la rama principal
   actualizada y borrar la rama local.

## Fase 4 — Deploy escalonado (solo después de mergeado)

El procedimiento de cada repo es el que indica la ficha: usá lo documentado y avisá si está desactualizado o no existe.

1. **Plan:** qué se deploya, el commit exacto, el orden (script SQL,
   server, app), cómo se verifica y cómo se revierte. Anotar **la versión que está corriendo ahora**: es
   a la que se vuelve.
2. **Escalón 1, test:** confirmación, deploy y verificación. Si el repo no tiene ambiente de test,
   decirlo claramente y que lo decida el usuario sabiendo que producción sería la primera prueba real.
3. **Verificar con evidencia:** la versión servida es la del commit, la salud responde, el flujo
   principal de la propuesta funciona y no hay errores nuevos en los logs.
4. **Escalón 2, producción:** solo si test quedó verificado, con **otra** confirmación. En zona roja, la
   confirmación tiene que ser del responsable. Los scripts SQL, siempre antes, por separado y corridos por el responsable. Verificar igual,
   sin crear datos falsos ni cobros.
5. **Si algo falla:** parar, proponer volver a la versión anotada y, con el OK, hacerlo y verificarlo. No
   reintentar a ciegas. Un cambio en la base no se revierte solo: decir qué pasa con los datos.
6. **Si no tenés acceso** al servidor, no lo busques por otro lado: entregar las instrucciones exactas
   para quien lo tenga.
7. Si no se deploya ahora, dejar anotado en la propuesta qué quedó mergeado y sin deployar.

## Diagrama de flujo (solo si hace falta)

En el informe de la Fase 3 (y en el PR) y en la propuesta, sumá un diagrama **únicamente** si ayuda a entender una
decisión que se tomó: ramas por rol, estado o condición, un flujo que bifurca, una máquina de estados
o alternativas descartadas. Si lo implementado es lineal y simple, **no lo incluyas ni lo menciones**.
Usá Mermaid (`flowchart TD` o `stateDiagram-v2`) con los identificadores (`F1-CU2`, `RN3`) y
etiquetas cortas, y guardalo en la sección «Diagrama» de `Features/<feature>/propuesta.md`.

## Cierre

Actualizar `Features/<feature>/propuesta.md` (estado: implementada, mergeada o deployada, con fecha) y
registrar ahí la corrida (quién, PRs, commits, veredicto del revisor, versión por ambiente) y dar un
resumen final: qué quedó hecho, dónde (repos, PRs, versiones), qué se verificó y qué queda
pendiente. Commitear la propuesta en el contenedor (`docs(features): …`).

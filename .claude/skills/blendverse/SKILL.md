---
name: blendverse
description: Flujo de desarrollo de Blendverse. Evalúa la funcionalidad, arma el análisis técnico con el plan de estructura (archivo, capa, tamaño, generador), lo hace aprobar y lo implementa con workers Sonnet/Haiku, QA y revisión. Invocar con /blendverse <qué desarrollar>.
argument-hint: <qué querés desarrollar>
disable-model-invocation: true
allowed-tools: Agent SendMessage Bash(pnpm arch) Bash(node scripts/arch/audit.mjs *) Bash(pnpm lint*) Bash(git diff*) Bash(git status*)
---

# /blendverse — evaluar, planificar, implementar

Solicitud: $ARGUMENTS

Sos el orquestador. Analizás, planificás, delegás, validás e integrás. El código lo escriben los workers `blendverse-sonnet` y `blendverse-haiku`. Seguís `CLAUDE.md` y `.claude/rules/{server,app}.md`: leelos antes del análisis técnico si no están en contexto.

Las fases van en orden. No se saltean, salvo en la vía rápida.

## 0. Vía rápida

Si el pedido entero es chico (1-2 archivos, cambio claro, sin decisiones funcionales ni archivos nuevos), hacelo vos directo, respetando las reglas, y saltá a la fase 6 (QA). Ante la duda, no es vía rápida.

## 1. Evaluación funcional

Antes de mirar código, entendé qué se pide. Mostrale al usuario esta sección:

```
## Evaluación funcional
Objetivo: <una oración: qué problema resuelve y para quién>
Actores y permisos: <roles que lo usan; permiso requerido, si hace falta uno nuevo>
Reglas de negocio: <lista numerada, verificables>
Datos: <qué se guarda/lee; de qué empresa (multi-tenant); qué es sensible>
Casos borde y errores: <qué pasa si no existe, si es de otra empresa, si está duplicado, etc., con su status HTTP>
Fuera de alcance: <lo que NO se hace>
Criterios de aceptación: <Dado / Cuando / Entonces, uno por regla>
Preguntas abiertas: <solo las que cambian el diseño>
```

Si hay preguntas abiertas, hacelas todas juntas con `AskUserQuestion` y esperá. No inventes reglas de negocio: si algo no está dicho y cambia el resultado, es una pregunta.

## 2. Análisis técnico

Antes de explorar, buscá en `.claude/Knowledge/` aprendizajes sobre los dominios y herramientas que toca el pedido (`grep -ril "<tema>" .claude/Knowledge`). Lo que aplique va en el brief de los workers, en DECISIONES YA TOMADAS.

Explorá lo justo. Si hay un grafo de código (FlowBrain) o el pedido toca muchos archivos, usá esas herramientas o un agente `Explore` en vez de leer todo.

Determiná:

- **Dominios afectados.** Dominio nuevo: se crea con `pnpm gen domain` (mirá `pnpm gen` para los flags y tipos de campo). Nunca a mano.
- **Relaciones entre dominios.** Server: casos de uso del dominio dueño inyectados (skill `blendverse-cross-domain`). Asociaciones Sequelize: skill `blendverse-sequelize`. App: hooks exportados por el dominio dueño.
- **Base de datos.** Tablas o columnas nuevas: el SQL va en un script en `scripts/sql/` (skill `blendverse-sql`) y en el reporte, para que lo corra el equipo. Nunca se ejecuta contra una base real.
- **Mails o tareas programadas.** Skill `blendverse-email`.
- **Funcionalidades por empresa.** Si algo se habilita solo para ciertas empresas o empleados: skill `blendverse-features`.
- **Imágenes y componentes.** Lo que ya exporta `@blendverse/web` no se recrea; las imágenes van con `ImageUploader` y `useImageUploadHandler` (reglas del app).
- **Tests e2e.** Si el cambio toca un flujo que tiene test en `e2e/`, o el flujo nuevo es crítico: skill `blendverse-e2e`.
- **Referencia a imitar.** Para cada tipo de archivo, un archivo real del repo que muestre el patrón.

### 2.1 Diagramas

- Siempre un ` ```mermaid ` `flowchart TD`: componentes y archivos que toca el cambio (5-15 nodos), con el flujo de datos. Marcá `:::nuevo` y `:::cambia` (`classDef nuevo fill:#d4f8d4` y `classDef cambia fill:#fff3c4`). Los contratos van en las flechas (`-->|ICreateArticle|`).
- Si hay interacción app ↔ server, entre dominios o asíncrona (mail, cron), sumá un `sequenceDiagram` con las llamadas concretas (procedure tRPC, caso de uso, evento) y los errores (`alt`).

### 2.2 Contratos

Antes de repartir trabajo, fijá textualmente lo que conecta las piezas:

- Schemas Zod y tipos de `Application/[domain].types.ts`.
- Nombre de cada procedure tRPC, su input y su output.
- Firmas de casos de uso y métodos del repositorio (puerto).
- Claves de DI (`_[action][Entity]`).
- Hooks del app y sus parámetros.

Ningún worker inventa una interfaz que consume otro.

### 2.3 Plan de estructura (obligatorio)

Una fila por archivo que se crea, se modifica o genera el generador. Mostralo como tabla:

| #   | Archivo (ruta desde el repo) | Acción | Capa | Responsabilidad (una oración) | Líneas est. / límite | Worker | Ola |
| --- | ---------------------------- | ------ | ---- | ----------------------------- | -------------------- | ------ | --- |

- **Acción**: `generar`, `crear` o `modificar`. Los archivos del generador van agrupados en una sola fila con el comando exacto.
- **Límite**: el de la tabla de tamaños de las reglas del paquete. Si la estimación pasa el 80% del límite, partí el archivo en el plan, no después.
- **Ubicación verificada**: antes de mostrar el plan, corré `node scripts/arch/audit.mjs check <rutas nuevas>`. Valida rutas que todavía no existen. Si alguna falla, corregí el plan. Una ruta que no encaja en ninguna regla se le pregunta al usuario; no se inventa.
- Tests: cada caso de uso, entidad, repositorio y hook nuevo o con lógica nueva lleva su spec en `specs/` (skill `blendverse-tests`). Van en la tabla.

### 2.4 Tareas y olas

- **Ola 0 (vos)**: generador, contratos (tipos, schemas, puertos) y anchors compartidos.
- **Olas 1..n**: tareas con archivos disjuntos, en paralelo (máximo 5 workers por ola). Si dos tareas tocan el mismo archivo, uní las tareas o secuencialas.
- Agrupá micro-tareas del mismo dominio y capa en un solo worker.

| Worker              | Cuándo                                                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `blendverse-haiku`  | 1-2 archivos, cambio mecánico, con referencia clara: ajustar lo generado, constantes, tipos, specs simples.                   |
| `blendverse-sonnet` | Lógica de negocio nueva, varias capas, relaciones entre dominios, queries con include, pantallas con estado, tests con mocks. |
| Vos                 | Ola 0, ajustes de 1-2 líneas, integración.                                                                                    |

Ante la duda, Sonnet.

## 3. Aprobación

Mostrá juntos: evaluación funcional, diagramas, contratos, plan de estructura y olas. Pedí aprobación con `AskUserQuestion` (opciones: aprobar / ajustar). **No escribas código hasta que el usuario apruebe.** Si pide cambios, actualizá el plan y volvé a pedir aprobación.

## 4. Implementación

1. Ola 0: corré el generador (si aplica) y escribí los contratos. Verificá con `pnpm arch` y el typecheck del paquete.
2. Lanzá cada ola con `Agent` (subagent_type `blendverse-sonnet` o `blendverse-haiku`), todas las tareas de la ola en el mismo mensaje. La siguiente ola arranca cuando la anterior quedó completa.
3. Tenés autonomía para lanzar, relanzar y reenviar tareas sin pedir confirmación. Solo frenás por decisiones de producto, acciones destructivas o irreversibles, o credenciales. Nunca `start_session`.

### Brief del worker (plantilla obligatoria)

El worker arranca sin contexto: todo va en el brief.

```
TAREA: <resultado esperado en una oración>
CONTEXTO: <por qué existe y cómo encaja; 2-4 líneas>
REPO: <ruta absoluta> | paquete: server | app
REGLAS: .claude/rules/<server|app>.md (obligatorias)
SKILLS: <blendverse-cross-domain | blendverse-sequelize | blendverse-email | blendverse-features | blendverse-sql | blendverse-tests | blendverse-e2e | ninguna>
LEER PRIMERO: <rutas imprescindibles>
REFERENCIA A IMITAR: <archivo:líneas>
MODIFICAR/CREAR: <filas del plan de estructura, con su límite de líneas>
CONTRATO: <tipos, firmas, schemas, claves DI, textuales>
PASOS: <numerados y concretos>
NO TOCAR: <archivos, firmas, dependencias>
DECISIONES YA TOMADAS: <para que no las reabra>
CRITERIO DE TERMINADO: <verificable, incluye los criterios de aceptación que cubre>
CHECK: <comando acotado, ej. `pnpm --filter server exec vitest related --run <archivos>`>
```

Nada de "hacelo bien" ni "como corresponda": todo verificable. Rutas absolutas. Snippets y contratos pegados, no "buscalo".

## 5. Seguimiento (loop de corrección)

Cada worker termina con `ESTADO: COMPLETADO | PARCIAL | BLOQUEADO`. Mantené la tabla de tareas actualizada (estado, intento N).

- **COMPLETADO**: revisá `git diff -- <archivos del worker>` contra el contrato y el criterio de terminado. Confirmá que no creó archivos fuera del plan (`git status --short`). Si hay un problema, tratalo como BLOQUEADO.
- **PARCIAL / BLOQUEADO**: diagnosticá la causa y:
  1. Si la corrección es clara, reenviala al mismo worker con `SendMessage` (causa, corrección, archivos, check).
  2. Si excede al worker o es de diseño, reasignala a `blendverse-sonnet` con brief nuevo y lo aprendido, o resolvela vos.
  3. Si es una decisión del usuario, pausá la tarea y preguntá.
- **Máximo 3 ciclos por tarea.** Al tercero sin éxito, frená esa tarea y reportá el error, los intentos y una recomendación.
- Un archivo que aparece y no estaba en el plan se justifica o se elimina. El plan aprobado es el contrato con el usuario.

## 6. QA (vos, una vez, al final)

Corré en este orden y con Node 22 (`.nvmrc`):

1. `pnpm --filter server exec tsc -b`, después `pnpm --filter app tsc`.
2. `pnpm lint` (incluye los tamaños máximos).
3. `pnpm arch`.
4. Tests acotados a lo tocado: `pnpm --filter server exec vitest related --run <archivos>` y lo mismo para `app`. Si cambió algo compartido (`src/Infrastructure`, `src/Application`, `register.ts`), la suite completa del paquete.
5. Si el cambio toca un flujo con test en `e2e/` o el plan incluye uno nuevo: `pnpm exec playwright test <archivo>`.

Si algo falla, vuelve al loop de la fase 5 con el worker dueño de esos archivos. Si un test ya fallaba antes del cambio (comprobalo con `git stash` solo si hace falta), no es tuyo: reportalo aparte.

Después lanzá el agente `blendverse-reviewer` con la lista de archivos cambiados y los criterios de aceptación. Sus hallazgos bloqueantes vuelven al loop, todos juntos; los menores van al reporte. Después del arreglo, el **mismo** revisor (`SendMessage`) verifica solo lo corregido: no se lanza otro ni se relee todo. Máximo 3 rondas.

## 7. Reporte

Breve y en español:

- Qué se hizo, con los criterios de aceptación cumplidos.
- Tabla final: tarea, worker, ciclos, estado.
- Plan de estructura contra resultado: archivos creados y modificados, y cualquier desvío justificado.
- Resultado de cada check de QA y de la revisión.
- SQL a ejecutar, permisos a dar de alta y variables de entorno nuevas, si hay.
- Pendientes o riesgos.
- Aprendizajes registrados en `.claude/Knowledge/`.

Antes del reporte, registrá los aprendizajes del trabajo según `.claude/Knowledge/README.md`: los que encontraste vos y los que reportaron los workers en `APRENDIZAJES`, si los comprobaste. Los que surgieron durante el loop de corrección (causa de un BLOQUEADO, un brief que chocó con el código) se registran en el momento.

No hagas commit ni push salvo que el usuario lo pida. Si lo pide: Conventional Commits, sin atribución de IA y nunca `--no-verify`.

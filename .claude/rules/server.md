---
paths:
  - 'packages/server/**'
---

# Server — Arquitectura hexagonal (DDD)

Stack: Express 5, tRPC v11, Sequelize v6 (MySQL), Awilix (`InjectionMode.CLASSIC`, `strict: true`), Zod, Vitest.

Flujo de una llamada: `Controller → Service → executeUseCase → UseCase → Repository (puerto) → RepositoryImplementation → Model`.

## Estructura de un dominio

```
packages/server/src/domains/[Domain]/
├── Domain/
│   ├── [Entity].entity.ts                    # Entidad (clase inmutable)
│   ├── [Domain].repository.ts                # Puerto: interface del repositorio y sus parámetros
│   ├── [Domain].types.ts                     # Interface de props de la entidad (I[Entity])
│   ├── [Domain].constants.ts                 # Constantes del dominio (si tiene)
│   └── index.ts
├── Application/
│   ├── UseCases/
│   │   ├── [Action][Entity].usecase.ts       # Un caso de uso por archivo
│   │   └── index.ts
│   ├── [domain].types.ts                     # Schemas Zod + tipos inferidos
│   ├── [Domain].service.ts                   # Orquesta los casos de uso
│   └── index.ts
├── Infrastructure/
│   ├── Controllers/[Domain].controller.ts    # Procedures tRPC + validación Zod
│   ├── Database/[Entity].model.ts            # Modelo Sequelize
│   ├── Database/[Domain]Repository.implementation.ts
│   ├── Database/Relations.ts                 # Asociaciones del dominio (si tiene)
│   ├── Routes/[Domain].routes.ts             # Procedures del dominio
│   ├── Routes/Router.ts                      # Exporta el tipo T[Domain]Router que usa el app
│   └── index.ts (y uno por subcarpeta)
├── [domain].di.ts                            # Registro Awilix del dominio
└── index.ts                                  # Barrel público: Application, Domain, Infrastructure/Routes y [domain].di
```

Tests: siempre en una carpeta `specs/` junto al archivo testeado (`UseCases/specs/CreateArticle.usecase.spec.ts`). Nunca mezclados con el código fuente.

**Un dominio nuevo se crea siempre con el generador**, nunca a mano: `pnpm gen domain <Domain> --entity <Entity> --table <tabla> --fields "<campos>"` (ver `pnpm gen`). Genera el CRUD multi-tenant completo con specs y lo registra. Después se adapta la lógica.

Si se crea a mano por una razón justificada, actualizar:

1. `src/domains/register.ts` → spread de `[domain]App`.
2. `src/Infrastructure/Routes/Router.ts` → spread de `[Domain]Routes()`.
3. `src/Infrastructure/Database/relations.ts` → si el dominio tiene `Relations.ts`, importarlo directo (no por barrel).

## Qué va en cada capa

| Capa                              | Contiene                                                                                | Nunca contiene                                                                      |
| --------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `Domain/`                         | Entidad, interface del repositorio, tipos de sus parámetros, constantes                 | Sequelize, tRPC, Zod, `requestContext` resuelto                                     |
| `Application/UseCases/`           | Una regla de negocio: valida, crea la entidad, llama al repositorio                     | `new` de dependencias, `TRPCError`, modelos Sequelize, repositorios de otro dominio |
| `Application/[Domain].service.ts` | Un método por caso de uso que delega con `executeUseCase`                               | Lógica de negocio                                                                   |
| `Infrastructure/Controllers/`     | Procedures tRPC: `protectedProcedure.input(schema).query/mutation(executeService(...))` | Lógica de negocio, acceso a datos                                                   |
| `Infrastructure/Database/`        | Modelo, implementación del repositorio, mapeo modelo → entidad                          | Reglas de negocio, helpers puros                                                    |
| `src/Infrastructure/utils/`       | Funciones puras compartidas (fechas, formateo, email, etc.)                             | Acceso a modelos                                                                    |

## Reglas

**Tipos**

- Los tipos de input se derivan con `z.infer<typeof Schema>` en `[domain].types.ts`. No se escriben interfaces a mano si existe el schema.
- Input primitivo (`number`, `string`) se declara inline: `type IGetEntity = IRequestContext & { input: number }`.
- Una interface en `Domain/` nunca está vacía ni es igual a su supertipo: si no agrega campos, usar el tipo heredado.

**Inyección de dependencias (Awilix)**

- El nombre del parámetro del constructor ES la clave de resolución. Copiarlo exacto del `[domain].di.ts` (cuidado con singular/plural). Si no coincide: `AwilixResolutionError: Could not resolve '<param>'`.
- Claves: `[domain]Repository`, `[domain]Service`, `[domain]Controller`, y `_[camelCaseUseCase]` para casos de uso. Las claves de casos de uso incluyen siempre la entidad (`_createArticle`); `_create`, `_update`, `_delete` están prohibidas porque colisionan en el merge global de `register.ts`.
- Nunca `new` de dependencias dentro de use cases, services o controllers: todo se inyecta por constructor.
- `container.resolve()` solo en los resolvers de arranque del `.di.ts`.

**Entre dominios**

- Un caso de uso solo inyecta repositorios de su propio dominio.
- Si necesita algo de otro dominio, inyecta un caso de uso del dominio dueño. Ese caso de uso se registra solo en el `.di.ts` del dueño.
- El `index.ts` de un dominio exporta `./Application`, `./Domain`, `./Infrastructure/Routes` y `./[domain].di`. Nunca `./Infrastructure` completo: expone Controllers y modelos y crea ciclos (lo bloquea ESLint).

**Imports de infraestructura**

- Dentro de `src/Infrastructure/**` y en los `*.model.ts`, importar el submódulo concreto (`@server/Infrastructure/Database`), nunca el barrel `@server/Infrastructure`: genera ciclos que cuelgan los specs.

**Multi-tenant (obligatorio)**

- `ownerId` sale solo del JWT verificado (`requestContext.values.ownerId`); nunca del input del cliente.
- Todo repositorio de datos de empresa extiende `TenantAwareRepository`:
  - `this.requireOwnerId(requestContext)` para lecturas: filtra con `where: { id_propietario: ownerId }`. Lanza 401 si no hay tenant.
  - `tenantCreate`, `tenantUpdate`, `tenantDelete` para escrituras: 404 si el registro es de otra empresa (anti-IDOR).
- Tablas hijas sin `id_propietario`: filtrar por el padre con `include` + `where: { id_propietario }` + `required: true`.
- Excepción única: un usuario puede leer su propio registro aunque el tenant difiera.
- Todo repositorio nuevo lleva un spec `specs/[Entity]Repository.tenant.spec.ts` que pruebe que otra empresa no lee ni modifica.

**Errores**

- Siempre `throw new AppError(mensaje, status, code?)`. Nunca `Error` ni `TRPCError` en Domain o Application.
- Status semántico: 400 validación de negocio, 401 sin autenticar, 403 sin permiso, 404 no existe, 409 conflicto de estado.

**Estilo**

- Sin magic strings: constantes en `Domain/[Domain].constants.ts`.
- Clases PascalCase, métodos y variables camelCase. Preferir `??` a un ternario equivalente.
- Helpers puros (sin modelo Sequelize) van en `src/Infrastructure/utils/`, nunca como métodos privados del repositorio.

## Nombres

| Artefacto                     | Patrón                                                  | Ejemplo                                |
| ----------------------------- | ------------------------------------------------------- | -------------------------------------- |
| Carpeta de dominio            | PascalCase, plural                                      | `Articles/`                            |
| Entidad                       | `[Entity].entity.ts`, clase singular                    | `Article.entity.ts` → `Article`        |
| Puerto                        | `[Domain].repository.ts`                                | `Articles.repository.ts`               |
| Tipos de Application          | `Application/[domain].types.ts`                         | `articles.types.ts`                    |
| Props de la entidad           | `Domain/[Domain].types.ts`                              | `Articles.types.ts`                    |
| Caso de uso                   | `[Action][Entity].usecase.ts`                           | `CreateArticle.usecase.ts`             |
| Service / Controller / Routes | `[Domain].service.ts` / `.controller.ts` / `.routes.ts` | `Articles.service.ts`                  |
| Modelo                        | `[Entity].model.ts`                                     | `Article.model.ts`                     |
| Implementación                | `[Domain]Repository.implementation.ts`                  | `ArticlesRepository.implementation.ts` |
| DI                            | `[domain].di.ts`, objeto `[domain]App`                  | `articles.di.ts` → `articlesApp`       |

## Tamaño máximo por archivo

Líneas de código sin contar líneas vacías, comentarios ni specs. Lo controla ESLint (`max-lines` en `eslint.config.js`, que es la fuente de verdad).

| Archivo                         | Máximo | Si se pasa                                                                                     |
| ------------------------------- | ------ | ---------------------------------------------------------------------------------------------- |
| `*.usecase.ts`                  | 80     | Dividir en dos casos de uso o extraer helpers puros a `Infrastructure/utils/`                  |
| `*.entity.ts`                   | 100    | Revisar si son dos entidades                                                                   |
| `*.types.ts`                    | 120    | Separar schemas por caso de uso                                                                |
| `*.controller.ts`               | 150    | Revisar si el dominio debe dividirse                                                           |
| `*.model.ts`                    | 150    | —                                                                                              |
| `*.service.ts`                  | 200    | Revisar si el dominio debe dividirse                                                           |
| `*Repository.implementation.ts` | 300    | Extraer mapeos a un `[Entity].mapper.ts` en `Database/` y queries complejas a archivos propios |
| Cualquier otro                  | 200    | —                                                                                              |

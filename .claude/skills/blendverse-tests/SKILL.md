---
name: blendverse-tests
description: Qué testear y cómo en Blendverse (Vitest) por tipo de archivo: entidad, caso de uso, repositorio multi-tenant, controller, hooks y componentes del app, con referencias reales. Usar al escribir o completar specs.
---

# Tests

Vitest en ambos paquetes. Los specs van en `specs/` junto al archivo testeado, con el mismo nombre más `.spec.ts` (`.spec.tsx` en el app). Imitá siempre la referencia real del tipo de archivo.

## Qué se testea

Se testea **comportamiento de negocio y errores**, no implementación. Por cada regla de negocio y cada criterio de aceptación del plan, al menos un caso. Por cada `AppError` que lanza el código, un caso que verifique el `statusCode`.

| Archivo                         | Obligatorio                   | Casos mínimos                                                                                                                           | Referencia                                                                                   |
| ------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `*.entity.ts`                   | Sí                            | `create` con datos válidos, valores por defecto, validaciones que lanza, `values`/`toJSON`                                              | `server/src/domains/Users/Domain/specs/User.entity.spec.ts`                                  |
| `*.usecase.ts`                  | Sí                            | Camino feliz; cada error (status); que no llame al repositorio cuando corta antes; dependencias ajenas llamadas con el `requestContext` | `server/src/domains/Features/Application/UseCases/specs/GetFeatureEmployees.usecase.spec.ts` |
| `*Repository.implementation.ts` | Sí, `.tenant.spec.ts`         | Lecturas filtran por `id_propietario`; sin ownerId → 401 y no consulta; escrituras de otra empresa → 404                                | `server/src/domains/Users/Infrastructure/Database/specs/UsersRepository.tenant.spec.ts`      |
| `*.service.ts`                  | Si tiene algo más que delegar | Delega al caso de uso correcto con el input                                                                                             | `server/src/domains/Features/Application/specs/Features.service.spec.ts`                     |
| `*.controller.ts`               | Si tiene validación propia    | El schema rechaza input inválido; procedure protegido                                                                                   | `server/src/domains/Features/Infrastructure/Controllers/specs/Features.controller.spec.ts`   |
| `[domain].di.ts`                | Si agrega claves              | Todas las claves resuelven                                                                                                              | `server/src/domains/Features/specs/features.di.spec.ts`                                      |
| Hook query / mutation (app)     | Sí                            | Llama al service con los parámetros; en mutación: toast de éxito/error e invalidación de caché                                          | `app/src/Domains/Users/Hooks/specs/useAddUser.spec.tsx`                                      |
| Componente con lógica (app)     | Sí                            | Render de cada estado (cargando, error, vacío, datos) e interacción principal                                                           | `app/src/Domains/Auth/Components/specs/LoginForm.spec.tsx`                                   |
| Schema de formulario (app)      | Sí                            | Acepta lo válido, rechaza cada regla                                                                                                    | specs que genera `pnpm gen domain`                                                           |

No requieren test: barrels `index.ts`, modelos Sequelize sin lógica, tipos, constantes, routers y menús sin condiciones.

## Convenciones

**Server**

- Casos de uso: instanciarlos con `new` pasando mocks por constructor (`{ metodo: vi.fn() }` y `as never`). No usar el contenedor de Awilix salvo en el spec del `.di.ts`.
- `requestContext`: `new RequestContext(userId, requestId, ownerId)` de `@server/Application`.
- Errores: `await expect(promise).rejects.toMatchObject({ statusCode: 403 })`.
- Repositorios: `vi.mock('../[Entity].model', ...)` con los métodos de Sequelize como `vi.fn()`, y verificar el `where` de la llamada (`model.findAll.mock.calls[0][0].where`).
- `beforeEach(() => vi.clearAllMocks())` y valores por defecto de los mocks en el `beforeEach`; cada test cambia solo lo que prueba.

**App**

- Mockear el `[Domain].service` (los `useQuery`/`useMutation` de tRPC) con `vi.hoisted` + `vi.mock`, y `sonner` para los toasts.
- Probar lo que ve el usuario (`@testing-library/react`: roles y textos), no el estado interno.

## Nombres de los tests

`describe('<Clase o hook>')` y cada `it` dice el comportamiento con su condición: `it('throws 403 when the caller lacks the admin permission')`. Un comportamiento por `it`.

## Correr

```bash
pnpm --filter server exec vitest related --run <archivos tocados>
pnpm --filter app exec vitest related --run <archivos tocados>
```

Con Node 22 (`.nvmrc`). Un spec que falla no se "arregla" cambiando la expectativa para que pase: si el código está bien y el test mal, explicalo en el reporte.

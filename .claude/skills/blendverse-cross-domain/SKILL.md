---
name: blendverse-cross-domain
description: Cómo un dominio de Blendverse usa datos o reglas de otro dominio sin acoplarse (server por casos de uso inyectados, app por hooks exportados). Usar cuando un caso de uso, pantalla o hook necesita algo de otro dominio.
---

# Relaciones entre dominios

Principio: **el dominio dueño de un dato es el único que lo lee o lo escribe.** Los demás le piden ese dato a través de un caso de uso (server) o de un hook (app).

## Server

### Patrón

1. **En el dominio dueño**, creá (o reutilizá) un caso de uso que devuelva exactamente lo que el consumidor necesita: `GetEmailsByUsersId`, `GetPermissionsByUser`. Se registra **solo** en el `.di.ts` del dueño con su clave `_[action][Entity]`.
2. **En el consumidor**, inyectalo por constructor con esa misma clave e importá la clase por su ruta directa:

```ts
import { GetPermissionsByUser } from '@server/domains/Permissions/Application/UseCases/GetPermissionsByUser.usecase';

export class GetManageableCompanyFeatureId implements IUseCase<number> {
  constructor(
    private readonly featuresRepository: FeaturesRepository,       // repo propio
    private readonly _getPermissionsByUser: GetPermissionsByUser,   // caso de uso de otro dominio
  ) {}

  async execute({ input, requestContext }: IGetManageableCompanyFeatureId) {
    const permissions = await this._getPermissionsByUser.execute({ requestContext });
    ...
  }
}
```

3. **No registres** el caso de uso ajeno en el `.di.ts` del consumidor: `src/domains/register.ts` une todos los `[domain]App`, así que la clave ya existe en el contenedor.
4. Pasá siempre el mismo `requestContext`: el dueño aplica su propio filtro multi-tenant.

Referencia real: `domains/Features/Application/UseCases/GetManageableCompanyFeatureId.usecase.ts`.

### Datos de dos dominios a la vez (ej. listado con nombre de usuario)

- Pedí los ids con tu repositorio, después los datos al dueño en **una sola llamada** por array de ids (`GetEmailsByUsersId`, input `number[]`), y uní en memoria con un `Map`. Nunca una llamada por fila.
- Si la unión tiene que filtrar u ordenar en la base, va como `include` en tu repositorio (skill `blendverse-sequelize`). Es el único lugar donde se importa un modelo de otro dominio.

### Prohibido

- Inyectar el repositorio de otro dominio (`usersRepository` en un caso de uso de Features).
- Importar modelos o `Infrastructure` de otro dominio fuera de `Infrastructure/Database/` (`*.model.ts`, `Relations.ts`, repositorio).
- Duplicar en tu dominio una query sobre una tabla ajena.
- Devolver la entidad completa del otro dominio cuando alcanza con dos campos: el caso de uso del dueño devuelve solo lo necesario, nunca passwords ni tokens.

### Tests

En el spec del consumidor, el caso de uso ajeno se mockea como `{ execute: vi.fn() }` y se verifica que reciba el `requestContext`. Si el dueño lanza `AppError`, el consumidor lo deja propagar salvo que la regla diga otra cosa.

## App

- Un dominio usa datos de otro solo con los **hooks exportados** por su `index.ts` (`import { useGetUsers } from '@app/Domains/Users'`). Nunca su service, sus componentes internos ni `trpc` directo contra procedures del otro dominio.
- Si el hook que necesitás no existe, se crea en el dominio dueño y se exporta desde su `Hooks/index.ts`.
- Para invalidar caché de otro dominio después de una mutación, usá el hook de caché que exporta el dueño (ej. `useCacheUsers`).

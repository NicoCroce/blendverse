---
name: blendverse-features
description: Funcionalidades por empresa con excepción por empleado en Blendverse (dominio Features, FEATURE_CODES, PERMISSION_FEATURES, IsUserFeatureEnabled). Usar cuando algo se habilita solo para ciertas empresas o empleados, o cuando un permiso depende de un plan o módulo contratado.
---

# Funcionalidades por empresa (feature flags)

## Cómo funciona

Tres tablas (`scripts/sql/2026-12-06-funcionalidades.sql`):

- `Funcionalidades`: catálogo, con `codigo` único.
- `Propietarios_funcionalidades`: qué empresa tiene cada funcionalidad.
- `Usuarios_funcionalidades`: excepciones por empleado. `habilitado = false` se la quita a ese empleado.

La empresa es la llave maestra: si no tiene la funcionalidad, nadie la tiene. Si la tiene, todos sus empleados la tienen salvo los que tengan una excepción. Un empleado nuevo queda habilitado sin hacer nada.

## Piezas existentes (no recrear)

Dominio `packages/server/src/domains/Features/`:

| Clave DI                         | Devuelve                | Uso                                                                     |
| -------------------------------- | ----------------------- | ----------------------------------------------------------------------- |
| `_isUserFeatureEnabled`          | `boolean`               | ¿Este usuario la tiene? Es la consulta para proteger una regla          |
| `_isCompanyFeatureEnabled`       | `boolean`               | ¿La empresa del contexto la tiene?                                      |
| `_isFeatureEnabled`              | `{ company, user }`     | Estado para la empresa y el usuario del contexto                        |
| `_getManageableCompanyFeatureId` | `number` o lanza 403    | Guard de administración: exige el permiso `features-admin` y la empresa |
| `_getFeatureEmployees`           | Empleados con su estado | Pantalla de administración                                              |
| `_setFeatureEmployees`           | `{ updated }`           | Habilita o deshabilita empleados                                        |

tRPC, todo con `protectedProcedure`: `features.isEnabled`, `features.getEmployees` y `features.setEmployees`. Los dos últimos exigen `FEATURES_ADMIN_PERMISSION` (`features-admin`).

## Agregar una funcionalidad

1. Declarar el código en `FEATURE_CODES` (`Features/Domain/Features.constants.ts`). El schema Zod rechaza cualquier código que no esté ahí.
2. Script en `scripts/sql/` que la inserte en `Funcionalidades` y la vincule a las empresas en `Propietarios_funcionalidades` (skill `blendverse-sql`).
3. Elegir cómo se protege (abajo).

En la rama `macrosistemas`, `FEATURE_CODES` y `PERMISSION_FEATURES` quedan vacíos: los códigos son de cada producto y se agregan en su repo.

## Proteger con un permiso (lo normal)

Si la funcionalidad se accede con un permiso, mapearlo en `PERMISSION_FEATURES` (`Permissions/Domain/Permissions.constants.ts`):

```ts
export const PERMISSION_FEATURES: Record<string, FeatureCode> = {
  'reports-access': FEATURE_CODES.REPORTS,
};
```

`GetPermissionsByUser` omite ese permiso si el usuario no tiene la funcionalidad. No hay que tocar nada más: el server ya no lo devuelve y en el app `useHasPermission` da `false`, así que menús, rutas y botones que dependen del permiso desaparecen solos.

## Proteger una regla en un caso de uso

Cuando no hay un permiso de por medio, el caso de uso inyecta `_isUserFeatureEnabled` y corta con 403. Referencia real: `Permissions/Application/UseCases/GetPermissionsByUser.usecase.ts`.

```ts
import { IsUserFeatureEnabled } from '@server/domains/Features/Application/UseCases/IsUserFeatureEnabled.usecase';

constructor(
  private readonly reportsRepository: ReportsRepository,
  private readonly _isUserFeatureEnabled: IsUserFeatureEnabled,
) {}

const enabled = await this._isUserFeatureEnabled.execute({
  input: { feature: FEATURE_CODES.REPORTS, userId: requestContext.values.userId },
  requestContext,
});
if (!enabled) throw new AppError('Funcionalidad no habilitada', 403, 'FORBIDDEN');
```

El nombre del parámetro es la clave de DI: copiarlo exacto. El caso de uso se registra solo en `features.di.ts`, que es el dominio dueño (skill `blendverse-cross-domain`).

## Reglas

- El control va siempre en el server. Ocultar un botón en el app no protege nada.
- Nunca el código como texto suelto: siempre `FEATURE_CODES.X`.
- La empresa sale del `requestContext`. Ningún input del cliente dice para qué empresa se consulta.
- Nunca consultar los modelos de Features desde otro dominio: se usan sus casos de uso.
- El app no tiene todavía un hook para `features.isEnabled`. Si una pantalla necesita ese estado sin pasar por un permiso, definir en el plan de estructura dónde va el hook antes de crearlo.

## Decisiones para la evaluación funcional

- ¿Se protege con un permiso existente, con uno nuevo o directo en el caso de uso?
- ¿Qué empresas la tienen al desplegar? Sin el vínculo en `Propietarios_funcionalidades`, nadie la ve.
- ¿Qué ve un usuario sin la funcionalidad: nada, o un aviso de que no está contratada?

## Tests

- Caso de uso protegido: `_isUserFeatureEnabled` mockeado (`{ execute: vi.fn() }`), un caso habilitado y uno deshabilitado que verifique el 403 y que no llegue al repositorio.
- Referencias: `Features/Application/UseCases/specs/IsUserFeatureEnabled.usecase.spec.ts` y `Features/specs/features.di.spec.ts`.

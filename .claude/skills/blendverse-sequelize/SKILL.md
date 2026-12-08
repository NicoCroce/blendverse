---
name: blendverse-sequelize
description: Asociaciones Sequelize v6 en Blendverse (Relations.ts por dominio, include con filtro multi-tenant, mapeo a entidad). Usar al relacionar modelos, consultar con include o filtrar tablas hijas sin id_propietario.
---

# Asociaciones Sequelize

## Dónde se declaran

- **Nunca** en el `.model.ts`. Cada dominio declara sus asociaciones en `Infrastructure/Database/Relations.ts`, en una función `relate[Domain]()`.
- Esa función se llama desde `packages/server/src/Infrastructure/Database/relations.ts` (importada por ruta directa, no por barrel). Si creás el `Relations.ts` de un dominio, agregá la línea ahí.
- Cada dominio declara las asociaciones **de sus propios modelos**. Puede importar un modelo de otro dominio por ruta directa (`@server/domains/Users/Infrastructure/Database/Users.model`) para asociarlo.

```ts
// domains/Features/Infrastructure/Database/Relations.ts
export const relateFeatures = () => {
  FeaturesModel.hasMany(CompanyFeaturesModel, {
    foreignKey: 'id_funcionalidad',
  });
  CompanyFeaturesModel.belongsTo(FeaturesModel, {
    foreignKey: 'id_funcionalidad',
    as: 'Feature',
  });

  UserModel.hasMany(UserFeaturesModel, {
    foreignKey: 'id_usuario',
    as: 'UserFeatures',
  });
  UserFeaturesModel.belongsTo(UserModel, { foreignKey: 'id_usuario' });
};
```

- Siempre `foreignKey` explícita (las columnas están en español: `id_usuario`, `id_propietario`). Siempre `as` cuando se vaya a usar en un `include`, y el mismo `as` en ambos lados de la consulta.
- Declará las dos direcciones solo si se usan las dos.

## Consultar con include (multi-tenant)

```ts
const rows = await CompanyFeaturesModel.findAll({
  where: { id_propietario: this.requireOwnerId(requestContext) },
  include: [
    {
      model: FeaturesModel,
      as: 'Feature',
      where: { codigo: feature },
      attributes: [], // solo las columnas necesarias; [] si solo filtra
      required: true, // INNER JOIN cuando el include filtra
    },
  ],
});
```

- **Tabla hija sin `id_propietario`**: el filtro de empresa va en el padre, con `include` + `where: { id_propietario }` + `required: true`. Sin `required: true` el filtro no restringe y aparecen filas de otra empresa.
- `attributes` explícitos en cada `include`. Nunca traer `password` ni tokens de `Users`.
- Escrituras: `tenantCreate` / `tenantUpdate` / `tenantDelete` de `TenantAwareRepository`, nunca `Model.update` directo sobre datos de empresa.

## Tipar y mapear

- Los campos que trae un `include` se declaran en la clase del modelo: `declare Feature?: FeaturesModel;`. Nada de `(row as any).Feature`.
- El repositorio **siempre** devuelve entidades de dominio (`Entity.create({...})`), nunca instancias del modelo. Si el mapeo es largo, extraelo a `Infrastructure/Database/[Entity].mapper.ts`.
- Si la entidad expone un dato del include (ej. `userName`), se agrega como opcional en `I[Entity]` (`Domain/[Domain].types.ts`) y en la entidad.

## Ciclos de import

Si dos modelos se necesitan mutuamente, la asociación va en el `Relations.ts` de uno solo; los `.model.ts` no se importan entre sí.

## Checklist

- [ ] Asociación en `Relations.ts`, función registrada en `Infrastructure/Database/relations.ts`.
- [ ] Todo `findAll`/`findOne` filtra por empresa (propia o por el padre con `required: true`).
- [ ] `attributes` explícitos, sin datos sensibles.
- [ ] El repositorio devuelve entidades.
- [ ] El spec `.tenant.spec.ts` cubre que otra empresa no ve los registros relacionados.

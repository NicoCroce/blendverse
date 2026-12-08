import { asValue, createContainer, InjectionMode } from 'awilix';
import { describe, expect, it, vi } from 'vitest';
import { registerDomains } from '@server/domains/register';

// Evita el ciclo del barrel @server/Infrastructure al importar los modelos:
// la conexión es lazy, así que no se conecta a la base de datos.
vi.mock('@server/Infrastructure', async () => {
  const { router, protectedProcedure } =
    await import('@server/Infrastructure/trpc/TrpcInstance.js');
  const { sequelize } =
    await import('@server/Infrastructure/Database/connection.js');
  return { router, protectedProcedure, sequelize };
});

// Resuelve el grafo completo, sin conectar a la base de datos.
const container = createContainer({
  injectionMode: InjectionMode.CLASSIC,
  strict: true,
});
container.register({ app: asValue({}), ...registerDomains() });

describe('features DI', () => {
  it.each([
    'featuresController',
    'permissionsController',
    '_isCompanyFeatureEnabled',
    '_isUserFeatureEnabled',
    '_isFeatureEnabled',
    '_getManageableCompanyFeatureId',
    '_getFeatureEmployees',
    '_setFeatureEmployees',
    '_getPermissionsByUser',
  ])('resolves %s', (key) => {
    expect(container.resolve(key)).toBeDefined();
  });
});

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  modelsAtInit: [] as string[],
  listen: vi.fn(),
}));

vi.mock('dotenv', () => ({ default: { config: vi.fn() } }));
vi.mock('express', () => ({ default: () => ({ listen: mocks.listen }) }));
vi.mock('../Infrastructure/Middlewares', () => ({ initMiddlewares: vi.fn() }));
vi.mock('../Infrastructure/di/register.js', () => ({ registerDI: vi.fn() }));
vi.mock('../Infrastructure/Routes/Router.js', () => ({
  InstanceMainRouter: vi.fn(),
}));
vi.mock('../Infrastructure/Scheduler/index.js', () => ({
  initScheduler: vi.fn(),
}));
// La conexión es la real, salvo que no se conecta y anota qué había cargado.
vi.mock('../Infrastructure/Database/connection', async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import('../Infrastructure/Database/connection')
    >();
  return {
    ...original,
    connect: vi.fn(),
    initSequelize: () => {
      mocks.modelsAtInit = Object.keys(original.sequelize.models).sort();
      return original.initSequelize();
    },
  };
});

describe('models at server startup', () => {
  beforeAll(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await import('../index.js');
    await vi.waitFor(() => expect(mocks.listen).toHaveBeenCalled());
  });
  afterAll(() => {
    vi.restoreAllMocks();
  });

  // initSequelize crea otra conexión: lo ya cargado queda en la anterior.
  it('loads the related models before creating the connection', () => {
    expect(mocks.modelsAtInit).toEqual([
      'CompaniesModel',
      'CompanyFeaturesModel',
      'FeaturesModel',
      'Ownersys',
      'PermissionsModel',
      'Profile',
      'RolesModel',
      'Theme',
      'User',
      'UserFeaturesModel',
      'Userprofile',
    ]);
  });

  it('relates the users with their company, roles, profiles and features', async () => {
    // Se importa recién acá: el arranque tiene que ser el primero en cargarlo.
    const { UserModel } =
      await import('@server/domains/Users/Infrastructure/Database/Users.model.js');

    expect(Object.keys(UserModel.associations).sort()).toEqual([
      'CompaniesModel',
      'RolesModels',
      'UserFeatures',
      'Userprofiles',
    ]);
  });
});

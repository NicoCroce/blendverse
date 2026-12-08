import { RequestContext } from '@server/Application';
import { Op } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FeaturesRepositoryImplementation } from '../FeaturesRepository.implementation';

const mocks = vi.hoisted(() => ({
  companyFindOne: vi.fn(),
  userFeatureFindOne: vi.fn(),
  bulkCreate: vi.fn(),
  userFindAll: vi.fn(),
}));

vi.mock('../CompanyFeatures.model', () => ({
  CompanyFeaturesModel: { findOne: mocks.companyFindOne },
}));
vi.mock('../Features.model', () => ({ FeaturesModel: {} }));
vi.mock('../UserFeatures.model', () => ({
  UserFeaturesModel: {
    findOne: mocks.userFeatureFindOne,
    bulkCreate: mocks.bulkCreate,
  },
}));
vi.mock('@server/domains/Users/Infrastructure/Database/Users.model', () => ({
  UserModel: { findAll: mocks.userFindAll },
}));

const requestContext = new RequestContext(1, 'req-1', 10);
const noOwnerContext = new RequestContext(1, 'req-1', 0);
const repository = new FeaturesRepositoryImplementation();

const buildUser = (id: number, exceptions: unknown[]) => ({
  id,
  nombre: 'Ana',
  apellido: 'Paz',
  email: 'ana@example.com',
  get: () => exceptions,
});

describe('FeaturesRepositoryImplementation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // El vínculo 5 pertenece al tenant 10 salvo que el test diga lo contrario.
    mocks.companyFindOne.mockResolvedValue({ id: 5 });
  });

  it('looks up the company link by owner and feature code', async () => {
    await expect(
      repository.getCompanyFeatureId({ feature: 'demo', requestContext }),
    ).resolves.toBe(5);

    expect(mocks.companyFindOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id_propietario: 10 },
        include: [
          expect.objectContaining({
            where: { codigo: 'demo' },
            required: true,
          }),
        ],
      }),
    );
  });

  it('rejects with 401 without querying when there is no owner', async () => {
    await expect(
      repository.getCompanyFeatureId({
        feature: 'demo',
        requestContext: noOwnerContext,
      }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(mocks.companyFindOne).not.toHaveBeenCalled();
  });

  it('only considers disabling exceptions of the link', async () => {
    mocks.userFeatureFindOne.mockResolvedValue(null);

    await expect(
      repository.isUserFeatureDisabled({
        userId: 2,
        companyFeatureId: 5,
        requestContext,
      }),
    ).resolves.toBe(false);

    expect(mocks.companyFindOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 5, id_propietario: 10 } }),
    );
    expect(mocks.userFeatureFindOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id_usuario: 2,
          id_propietario_funcionalidad: 5,
          habilitado: false,
        },
      }),
    );
  });

  it('rejects with 404 a company link of another tenant', async () => {
    mocks.companyFindOne.mockResolvedValue(null);

    await expect(
      repository.isUserFeatureDisabled({
        userId: 2,
        companyFeatureId: 77,
        requestContext,
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(mocks.userFeatureFindOne).not.toHaveBeenCalled();
  });

  it('lists the company employees with their feature state', async () => {
    mocks.userFindAll.mockResolvedValue([
      buildUser(2, []),
      buildUser(3, [{ id: 1 }]),
    ]);

    const result = await repository.getFeatureEmployees({
      companyFeatureId: 5,
      search: 'an',
      requestContext,
    });

    expect(result.map(({ values }) => values.enabled)).toEqual([true, false]);

    const [query] = mocks.userFindAll.mock.calls[0];
    expect(query.where).toEqual({
      id_propietario: 10,
      [Op.or]: [
        { nombre: { [Op.like]: '%an%' } },
        { apellido: { [Op.like]: '%an%' } },
        { email: { [Op.like]: '%an%' } },
      ],
    });
    expect(query.include[0].required).toBe(false);
    expect(query.order).toEqual([
      ['apellido', 'ASC'],
      ['nombre', 'ASC'],
    ]);
  });

  it('filters the ids by the company', async () => {
    mocks.userFindAll.mockResolvedValue([{ id: 2 }]);

    await expect(
      repository.getCompanyUserIds({ userIds: [2, 99], requestContext }),
    ).resolves.toEqual([2]);

    expect(mocks.userFindAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { [Op.in]: [2, 99] }, id_propietario: 10 },
      }),
    );
  });

  it('upserts the exceptions restoring soft-deleted rows', async () => {
    await repository.setUsersFeatureState({
      companyFeatureId: 5,
      userIds: [2, 3],
      enabled: true,
      requestContext,
    });

    expect(mocks.bulkCreate).toHaveBeenCalledWith(
      [2, 3].map((id_usuario) => ({
        id_usuario,
        id_propietario_funcionalidad: 5,
        habilitado: true,
        deletedAt: null,
      })),
      { updateOnDuplicate: ['habilitado', 'deletedAt', 'updatedAt'] },
    );
  });

  it('does not write on a company link of another tenant', async () => {
    mocks.companyFindOne.mockResolvedValue(null);

    await expect(
      repository.setUsersFeatureState({
        companyFeatureId: 77,
        userIds: [2],
        enabled: true,
        requestContext,
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(mocks.bulkCreate).not.toHaveBeenCalled();
  });
});

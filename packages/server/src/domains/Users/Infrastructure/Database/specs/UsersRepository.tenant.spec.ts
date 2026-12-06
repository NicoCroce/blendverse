import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RequestContext } from '@server/Application';

vi.mock('../Users.model', () => ({
  UserModel: {
    findAndCountAll: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
    create: vi.fn(),
  },
}));
vi.mock('@server/domains/Companies/Infrastructure', () => ({
  CompaniesModel: {},
}));
vi.mock('@server/domains/Permissions', () => ({ RolesModel: {} }));

import { UserModel } from '../Users.model';
import { UsersRepositoryImplementation } from '../UsersRepository.implementation';
import { User } from '../../../Domain';

const model = UserModel as unknown as Record<string, ReturnType<typeof vi.fn>>;

const ctx = (ownerId: number) =>
  ({ values: { ownerId, userId: 7 } }) as unknown as RequestContext;

describe('UsersRepositoryImplementation (tenant)', () => {
  const repo = new UsersRepositoryImplementation();

  beforeEach(() => vi.clearAllMocks());

  it('getUsers filtra por id_propietario', async () => {
    model.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
    await repo.getUsers({ requestContext: ctx(5) });
    expect(model.findAndCountAll.mock.calls[0][0].where).toMatchObject({
      id_propietario: 5,
    });
  });

  it('getUsers sin ownerId lanza 401', async () => {
    await expect(
      repo.getUsers({ requestContext: ctx(0) }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(model.findAndCountAll).not.toHaveBeenCalled();
  });

  it('getUser sin ownerId lanza 401 y no consulta', async () => {
    await expect(
      repo.getUser({ id: 1, requestContext: ctx(0) }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(model.findOne).not.toHaveBeenCalled();
  });

  it('updateUser sin ownerId lanza 401 y no consulta', async () => {
    const user = User.create({ id: 1, mail: 'a@a.com', name: 'Nombre' });
    await expect(
      repo.updateUser({ user, requestContext: ctx(0) }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(model.update).not.toHaveBeenCalled();
  });

  it('deleteUser sin ownerId lanza 401 y no consulta', async () => {
    await expect(
      repo.deleteUser({ id: 1, requestContext: ctx(0) }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(model.destroy).not.toHaveBeenCalled();
  });

  it('deleteUser usa where {id, id_propietario}', async () => {
    model.destroy.mockResolvedValue(1);
    const r = await repo.deleteUser({ id: 3, requestContext: ctx(5) });
    expect(r).toBe(3);
    expect(model.destroy).toHaveBeenCalledWith({
      where: { id: 3, id_propietario: 5 },
    });
  });

  it('deleteUser devuelve null si no afecta filas', async () => {
    model.destroy.mockResolvedValue(0);
    expect(await repo.deleteUser({ id: 3, requestContext: ctx(5) })).toBeNull();
  });

  it('registerUser sin ownerId lanza 401', async () => {
    const user = User.create({
      mail: 'a@a.com',
      name: 'Nombre',
      password: 'password123',
    });
    await expect(
      repo.registerUser({ user, requestContext: ctx(5) }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(model.create).not.toHaveBeenCalled();
  });
});

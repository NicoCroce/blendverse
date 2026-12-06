import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  user: { findOne: vi.fn() },
  roles: { findOne: vi.fn(), findAll: vi.fn() },
  ur: { findOne: vi.fn(), create: vi.fn(), destroy: vi.fn() },
}));

vi.mock('@server/domains/Users/Infrastructure/Database/Users.model', () => ({
  UserModel: m.user,
}));
vi.mock('../Roles.model', () => ({ RolesModel: m.roles }));
vi.mock('../Permissions.model', () => ({ PermissionsModel: {} }));
vi.mock('../Users_Roles.model', () => ({ Users_RolesModel: m.ur }));

import { RequestContext } from '@server/Application';
import { PermissionsRepositoryImplementation } from '../PermissionsRepository.implementation';

const ctxA = new RequestContext(1, 'r', 10);
const noOwner = new RequestContext(1, 'r', 0);
const repo = new PermissionsRepositoryImplementation();

describe('PermissionsRepository tenant isolation', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 sin ownerId y no toca los modelos', async () => {
    await expect(
      repo.associateUserToRole({
        userId: 2,
        role: 'Admin',
        requestContext: noOwner,
      }),
    ).rejects.toMatchObject({ statusCode: 401 });
    await expect(
      repo.dissociateUserToRole({ userId: 2, requestContext: noOwner }),
    ).rejects.toMatchObject({ statusCode: 401 });
    await expect(
      repo.getRoleByUser({ userId: 2, requestContext: noOwner }),
    ).rejects.toMatchObject({ statusCode: 401 });
    await expect(
      repo.getRoleByUserId({ userId: 2, requestContext: noOwner }),
    ).rejects.toMatchObject({ statusCode: 401 });
    await expect(
      repo.getPermissionsByUser({ requestContext: noOwner }),
    ).rejects.toMatchObject({ statusCode: 401 });
    for (const model of [m.user, m.roles, m.ur]) {
      Object.values(model).forEach((fn) => expect(fn).not.toHaveBeenCalled());
    }
  });

  it('associate/dissociate sobre usuario de otro tenant -> 404 sin escribir', async () => {
    m.user.findOne.mockResolvedValue(null);
    await expect(
      repo.associateUserToRole({
        userId: 2,
        role: 'Admin',
        requestContext: ctxA,
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      repo.dissociateUserToRole({ userId: 2, requestContext: ctxA }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(m.user.findOne).toHaveBeenCalledWith({
      where: { id: 2, id_propietario: 10 },
    });
    expect(m.ur.create).not.toHaveBeenCalled();
    expect(m.ur.destroy).not.toHaveBeenCalled();
  });

  it('associate: caso feliz crea la relación', async () => {
    m.user.findOne.mockResolvedValue({ id: 2 });
    m.ur.findOne.mockResolvedValue(null);
    m.roles.findOne.mockResolvedValue({ id: 7 });
    await repo.associateUserToRole({
      userId: 2,
      role: 'Admin',
      requestContext: ctxA,
    });
    expect(m.ur.create).toHaveBeenCalledWith({ id_usuario: 2, id_rol: 7 });
  });

  it('dissociate: caso feliz destruye', async () => {
    m.user.findOne.mockResolvedValue({ id: 2 });
    await repo.dissociateUserToRole({ userId: 2, requestContext: ctxA });
    expect(m.ur.destroy).toHaveBeenCalledWith({ where: { id_usuario: 2 } });
  });

  it('lecturas sobre usuario de otro tenant -> null', async () => {
    m.user.findOne.mockResolvedValue(null);
    expect(
      await repo.getRoleByUser({ userId: 2, requestContext: ctxA }),
    ).toBeNull();
    expect(
      await repo.getRoleByUserId({ userId: 2, requestContext: ctxA }),
    ).toBeNull();
    expect(m.ur.findOne).not.toHaveBeenCalled();
  });

  it('getRoleByUser caso feliz', async () => {
    m.user.findOne.mockResolvedValue({ id: 2 });
    m.ur.findOne.mockResolvedValue({ id_rol: 7 });
    m.roles.findOne.mockResolvedValue({ denominacion: 'Admin' });
    expect(await repo.getRoleByUser({ userId: 2, requestContext: ctxA })).toBe(
      'Admin',
    );
  });

  it('getPermissionsByUser filtra por tenant', async () => {
    m.user.findOne.mockResolvedValue({
      RolesModels: [{ PermissionsModels: [{ codigo: 'a' }] }],
    });
    expect(await repo.getPermissionsByUser({ requestContext: ctxA })).toEqual([
      'a',
    ]);
    expect(m.user.findOne.mock.calls[0][0].where).toEqual({
      id: 1,
      id_propietario: 10,
    });
  });
});

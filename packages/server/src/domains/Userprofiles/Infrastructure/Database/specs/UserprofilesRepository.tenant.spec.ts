import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  up: { findOne: vi.fn(), findAll: vi.fn(), create: vi.fn() },
  user: { findOne: vi.fn() },
  profile: { findOne: vi.fn() },
}));

vi.mock('../Userprofile.model', () => ({ UserprofileModel: m.up }));
vi.mock('@server/domains/Users/Infrastructure/Database/Users.model', () => ({
  UserModel: m.user,
}));
vi.mock('@server/domains/Profiles', () => ({ ProfileModel: m.profile }));
vi.mock('../Relations', () => ({}));

import { RequestContext } from '@server/Application';
import { Userprofile } from '../../../Domain';
import { UserprofilesRepositoryImplementation } from '../UserprofilesRepository.implementation';

const ctxA = new RequestContext(1, 'r', 10);
const noOwner = new RequestContext(1, 'r', 0);
const repo = new UserprofilesRepositoryImplementation();
const up = Userprofile.create({ id: 5, id_usuario: 2, id_perfil: 3 });

describe('UserprofilesRepository tenant isolation', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 sin ownerId y no toca los modelos', async () => {
    await expect(
      repo.createUserprofile({ userprofile: up, requestContext: noOwner }),
    ).rejects.toMatchObject({ statusCode: 401 });
    await expect(
      repo.updateUserprofile({ userprofile: up, requestContext: noOwner }),
    ).rejects.toMatchObject({ statusCode: 401 });
    await expect(
      repo.deleteUserprofile({ id: 5, requestContext: noOwner }),
    ).rejects.toMatchObject({ statusCode: 401 });
    await expect(
      repo.getAllProfilesByUser({ requestContext: noOwner }),
    ).rejects.toMatchObject({ statusCode: 401 });
    for (const model of [m.up, m.user, m.profile]) {
      Object.values(model).forEach((fn) => expect(fn).not.toHaveBeenCalled());
    }
  });

  it('create: usuario de otro tenant -> null sin crear', async () => {
    m.user.findOne.mockResolvedValue(null);
    const res = await repo.createUserprofile({
      userprofile: up,
      requestContext: ctxA,
    });
    expect(res).toBeNull();
    expect(m.user.findOne).toHaveBeenCalledWith({
      where: { id: 2, id_propietario: 10 },
    });
    expect(m.up.create).not.toHaveBeenCalled();
  });

  it('create: perfil de otro tenant -> null sin crear', async () => {
    m.user.findOne.mockResolvedValue({ id: 2 });
    m.profile.findOne.mockResolvedValue(null);
    const res = await repo.createUserprofile({
      userprofile: up,
      requestContext: ctxA,
    });
    expect(res).toBeNull();
    expect(m.up.create).not.toHaveBeenCalled();
  });

  it('create: caso feliz', async () => {
    m.user.findOne.mockResolvedValue({ id: 2 });
    m.profile.findOne.mockResolvedValue({ id: 3 });
    m.up.create.mockResolvedValue({ id: 5, id_usuario: 2, id_perfil: 3 });
    const res = await repo.createUserprofile({
      userprofile: up,
      requestContext: ctxA,
    });
    expect(res?.values.id).toBe(5);
  });

  it('update: fila de usuario ajeno -> null sin update', async () => {
    m.up.findOne.mockResolvedValue(null);
    const res = await repo.updateUserprofile({
      userprofile: up,
      requestContext: ctxA,
    });
    expect(res).toBeNull();
    const arg = m.up.findOne.mock.calls[0][0];
    expect(arg.include[0]).toMatchObject({
      as: 'User',
      required: true,
      where: { id_propietario: 10 },
    });
  });

  it('update: nuevo perfil de otro tenant -> null sin update', async () => {
    const instance = { update: vi.fn() };
    m.up.findOne.mockResolvedValue(instance);
    m.user.findOne.mockResolvedValue({ id: 2 });
    m.profile.findOne.mockResolvedValue(null);
    const res = await repo.updateUserprofile({
      userprofile: up,
      requestContext: ctxA,
    });
    expect(res).toBeNull();
    expect(instance.update).not.toHaveBeenCalled();
  });

  it('update: caso feliz', async () => {
    const instance = { update: vi.fn() };
    m.up.findOne.mockResolvedValue(instance);
    m.user.findOne.mockResolvedValue({ id: 2 });
    m.profile.findOne.mockResolvedValue({ id: 3 });
    const res = await repo.updateUserprofile({
      userprofile: up,
      requestContext: ctxA,
    });
    expect(res).toBe(5);
    expect(instance.update).toHaveBeenCalledWith({
      id_usuario: 2,
      id_perfil: 3,
    });
  });

  it('delete: ajeno -> null; propio -> destroy', async () => {
    m.up.findOne.mockResolvedValueOnce(null);
    expect(
      await repo.deleteUserprofile({ id: 5, requestContext: ctxA }),
    ).toBeNull();

    const instance = { destroy: vi.fn() };
    m.up.findOne.mockResolvedValueOnce(instance);
    expect(await repo.deleteUserprofile({ id: 5, requestContext: ctxA })).toBe(
      5,
    );
    expect(instance.destroy).toHaveBeenCalled();
  });

  it('getAllProfilesByUser filtra el include de User por tenant', async () => {
    m.up.findAll.mockResolvedValue([]);
    await repo.getAllProfilesByUser({ requestContext: ctxA });
    const include = m.up.findAll.mock.calls[0][0].include;
    expect(include[0]).toMatchObject({
      as: 'User',
      required: true,
      where: { id_propietario: 10 },
    });
  });
});

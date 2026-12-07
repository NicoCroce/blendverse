import { describe, expect, it, vi } from 'vitest';
import { GetPermissionsByUser } from '../GetPermissionsByUser.usecase';
import { RequestContext } from '@server/Application';

const mapping = vi.hoisted(() => ({
  features: {} as Record<string, string>,
}));

vi.mock('../../../Domain/Permissions.constants', () => ({
  getPermissionFeature: (permission: string) =>
    Object.prototype.hasOwnProperty.call(mapping.features, permission)
      ? mapping.features[permission]
      : undefined,
}));

const requestContext = new RequestContext(1, 'req-1', 10);

describe('GetPermissionsByUser usecase', () => {
  it('delegates to the repository and returns user permissions', async () => {
    mapping.features = {};
    const perms = ['users:read', 'users:write'];
    const repository = {
      getPermissionsByUser: vi.fn().mockResolvedValue(perms),
    };
    const isUserFeatureEnabled = { execute: vi.fn() };

    const useCase = new GetPermissionsByUser(
      repository as never,
      isUserFeatureEnabled as never,
    );
    const result = await useCase.execute({ requestContext });

    expect(result).toBe(perms);
    expect(repository.getPermissionsByUser).toHaveBeenCalledWith({
      requestContext,
    });
    expect(isUserFeatureEnabled.execute).not.toHaveBeenCalled();
  });

  describe('with permissions mapped to a feature', () => {
    const perms = ['users:read', 'reports:read', 'constructor'];
    const build = (enabled: boolean) => {
      mapping.features = { 'reports:read': 'reports' };
      const isUserFeatureEnabled = {
        execute: vi.fn().mockResolvedValue(enabled),
      };
      const useCase = new GetPermissionsByUser(
        { getPermissionsByUser: vi.fn().mockResolvedValue(perms) } as never,
        isUserFeatureEnabled as never,
      );
      return { useCase, isUserFeatureEnabled };
    };

    it('omits the permission when the feature is not enabled for the user', async () => {
      const { useCase, isUserFeatureEnabled } = build(false);

      await expect(useCase.execute({ requestContext })).resolves.toEqual([
        'users:read',
        'constructor',
      ]);
      expect(isUserFeatureEnabled.execute).toHaveBeenCalledWith({
        input: { feature: 'reports', userId: 1 },
        requestContext,
      });
    });

    it('keeps the permission when the feature is enabled', async () => {
      const { useCase } = build(true);

      await expect(useCase.execute({ requestContext })).resolves.toEqual(perms);
    });
  });
});

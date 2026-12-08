import { RequestContext } from '@server/Application';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FEATURES_ADMIN_PERMISSION } from '../../../Domain/Features.constants';
import { SetFeatureEmployees } from '../SetFeatureEmployees.usecase';
import { GetManageableCompanyFeatureId } from '../GetManageableCompanyFeatureId.usecase';

const requestContext = new RequestContext(1, 'req-1', 10);

const repository = {
  getCompanyFeatureId: vi.fn(),
  getCompanyUserIds: vi.fn(),
  setUsersFeatureState: vi.fn(),
};
const getPermissionsByUser = { execute: vi.fn() };

const useCase = new SetFeatureEmployees(
  repository as never,
  new GetManageableCompanyFeatureId(
    repository as never,
    getPermissionsByUser as never,
  ),
);
const input = { feature: 'demo', userIds: [2, 3, 99], enabled: false };

describe('SetFeatureEmployees use case', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPermissionsByUser.execute.mockResolvedValue([FEATURES_ADMIN_PERMISSION]);
    repository.getCompanyFeatureId.mockResolvedValue(5);
    repository.getCompanyUserIds.mockResolvedValue([2, 3]);
  });

  it('throws 403 when the caller lacks the admin permission', async () => {
    getPermissionsByUser.execute.mockResolvedValue([]);

    await expect(
      useCase.execute({ input, requestContext }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(repository.setUsersFeatureState).not.toHaveBeenCalled();
  });

  it('throws 403 when the company lacks the feature', async () => {
    repository.getCompanyFeatureId.mockResolvedValue(null);

    await expect(
      useCase.execute({ input, requestContext }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(repository.setUsersFeatureState).not.toHaveBeenCalled();
  });

  it('writes only the users of the company', async () => {
    await expect(useCase.execute({ input, requestContext })).resolves.toEqual({
      updated: 2,
    });

    expect(repository.setUsersFeatureState).toHaveBeenCalledWith({
      companyFeatureId: 5,
      userIds: [2, 3],
      enabled: false,
      requestContext,
    });
  });

  it('does not write when no user belongs to the company', async () => {
    repository.getCompanyUserIds.mockResolvedValue([]);

    await expect(useCase.execute({ input, requestContext })).resolves.toEqual({
      updated: 0,
    });
    expect(repository.setUsersFeatureState).not.toHaveBeenCalled();
  });
});

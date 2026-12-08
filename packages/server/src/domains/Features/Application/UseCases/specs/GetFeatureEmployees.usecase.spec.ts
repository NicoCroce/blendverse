import { RequestContext } from '@server/Application';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FEATURES_ADMIN_PERMISSION } from '../../../Domain/Features.constants';
import { GetFeatureEmployees } from '../GetFeatureEmployees.usecase';
import { GetManageableCompanyFeatureId } from '../GetManageableCompanyFeatureId.usecase';

const requestContext = new RequestContext(1, 'req-1', 10);

const repository = {
  getCompanyFeatureId: vi.fn(),
  getFeatureEmployees: vi.fn(),
};
const getPermissionsByUser = { execute: vi.fn() };

const useCase = new GetFeatureEmployees(
  repository as never,
  new GetManageableCompanyFeatureId(
    repository as never,
    getPermissionsByUser as never,
  ),
);

describe('GetFeatureEmployees use case', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPermissionsByUser.execute.mockResolvedValue([FEATURES_ADMIN_PERMISSION]);
    repository.getCompanyFeatureId.mockResolvedValue(5);
    repository.getFeatureEmployees.mockResolvedValue([]);
  });

  it('throws 403 when the caller lacks the admin permission', async () => {
    getPermissionsByUser.execute.mockResolvedValue([]);

    await expect(
      useCase.execute({ input: { feature: 'demo' }, requestContext }),
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(repository.getFeatureEmployees).not.toHaveBeenCalled();
  });

  it('throws 403 when the company lacks the feature', async () => {
    repository.getCompanyFeatureId.mockResolvedValue(null);

    await expect(
      useCase.execute({ input: { feature: 'demo' }, requestContext }),
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(repository.getFeatureEmployees).not.toHaveBeenCalled();
  });

  it('lists the employees trimming the search', async () => {
    await useCase.execute({
      input: { feature: 'demo', search: ' ana ' },
      requestContext,
    });

    expect(repository.getFeatureEmployees).toHaveBeenCalledWith({
      companyFeatureId: 5,
      search: 'ana',
      requestContext,
    });
  });
});

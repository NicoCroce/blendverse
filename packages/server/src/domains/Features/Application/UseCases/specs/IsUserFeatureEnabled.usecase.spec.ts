import { RequestContext } from '@server/Application';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IsUserFeatureEnabled } from '../IsUserFeatureEnabled.usecase';

const requestContext = new RequestContext(1, 'req-1', 10);
const repository = {
  getCompanyFeatureId: vi.fn(),
  isUserFeatureDisabled: vi.fn(),
};
const useCase = new IsUserFeatureEnabled(repository as never);
const input = { feature: 'demo', userId: 2 };

describe('IsUserFeatureEnabled use case', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is false without querying exceptions when the company lacks the feature', async () => {
    repository.getCompanyFeatureId.mockResolvedValue(null);

    await expect(useCase.execute({ input, requestContext })).resolves.toBe(
      false,
    );
    expect(repository.isUserFeatureDisabled).not.toHaveBeenCalled();
  });

  it('is true when the company has it and there is no disabling exception', async () => {
    repository.getCompanyFeatureId.mockResolvedValue(5);
    repository.isUserFeatureDisabled.mockResolvedValue(false);

    await expect(useCase.execute({ input, requestContext })).resolves.toBe(
      true,
    );
    expect(repository.isUserFeatureDisabled).toHaveBeenCalledWith({
      userId: 2,
      companyFeatureId: 5,
      requestContext,
    });
  });

  it('is false when the user has a disabling exception', async () => {
    repository.getCompanyFeatureId.mockResolvedValue(5);
    repository.isUserFeatureDisabled.mockResolvedValue(true);

    await expect(useCase.execute({ input, requestContext })).resolves.toBe(
      false,
    );
  });
});

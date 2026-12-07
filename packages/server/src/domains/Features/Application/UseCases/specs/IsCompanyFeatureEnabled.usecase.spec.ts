import { RequestContext } from '@server/Application';
import { describe, expect, it, vi } from 'vitest';
import { IsCompanyFeatureEnabled } from '../IsCompanyFeatureEnabled.usecase';

const requestContext = new RequestContext(1, 'req-1', 10);

describe('IsCompanyFeatureEnabled use case', () => {
  it.each([
    [5, true],
    [null, false],
  ])('maps the company feature id %s to %s', async (id, expected) => {
    const repository = { getCompanyFeatureId: vi.fn().mockResolvedValue(id) };
    const useCase = new IsCompanyFeatureEnabled(repository as never);

    await expect(
      useCase.execute({ input: { feature: 'demo' }, requestContext }),
    ).resolves.toBe(expected);
    expect(repository.getCompanyFeatureId).toHaveBeenCalledWith({
      feature: 'demo',
      requestContext,
    });
  });
});

import { RequestContext } from '@server/Application';
import { describe, expect, it, vi } from 'vitest';
import { IsFeatureEnabled } from '../IsFeatureEnabled.usecase';

const requestContext = new RequestContext(7, 'req-1', 10);

describe('IsFeatureEnabled use case', () => {
  it('returns company and user state using the context user', async () => {
    const company = { execute: vi.fn().mockResolvedValue(true) };
    const user = { execute: vi.fn().mockResolvedValue(false) };
    const useCase = new IsFeatureEnabled(company as never, user as never);

    await expect(
      useCase.execute({ input: { feature: 'demo' }, requestContext }),
    ).resolves.toEqual({ company: true, user: false });
    expect(user.execute).toHaveBeenCalledWith({
      input: { feature: 'demo', userId: 7 },
      requestContext,
    });
  });
});

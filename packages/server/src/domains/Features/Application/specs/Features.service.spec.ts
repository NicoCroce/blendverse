import { RequestContext } from '@server/Application';
import { describe, expect, it, vi } from 'vitest';
import { FeatureEmployee } from '../../Domain/FeatureEmployee.entity';
import { FeaturesService } from '../Features.service';

vi.mock('@server/Infrastructure/utils/pino', () => ({
  loggerContextInput: () => ({ info: vi.fn() }),
  loggerContext: () => ({ info: vi.fn(), error: vi.fn() }),
  logger: { info: vi.fn(), error: vi.fn() },
}));

const requestContext = new RequestContext(1, 'req-1', 10);

const employee = {
  id: 2,
  nombre: 'Ana',
  apellido: 'Paz',
  email: 'ana@example.com',
  enabled: true,
};

describe('FeaturesService', () => {
  it('returns plain employees', async () => {
    const service = new FeaturesService(
      {
        execute: vi.fn().mockResolvedValue([FeatureEmployee.create(employee)]),
      } as never,
      {} as never,
      {} as never,
    );

    await expect(
      service.getFeatureEmployees({
        input: { feature: 'demo' },
        requestContext,
      }),
    ).resolves.toStrictEqual([employee]);
  });

  it('delegates the update to the use case', async () => {
    const execute = vi.fn().mockResolvedValue({ updated: 1 });
    const service = new FeaturesService(
      {} as never,
      { execute } as never,
      {} as never,
    );
    const input = { feature: 'demo', userIds: [2], enabled: true };

    await expect(
      service.setFeatureEmployees({ input, requestContext }),
    ).resolves.toEqual({ updated: 1 });
    expect(execute).toHaveBeenCalledWith({ input, requestContext });
  });

  it('delegates the enabled query to the use case', async () => {
    const execute = vi.fn().mockResolvedValue({ company: true, user: true });
    const service = new FeaturesService(
      {} as never,
      {} as never,
      { execute } as never,
    );
    const input = { feature: 'demo' };

    await expect(
      service.isFeatureEnabled({ input, requestContext }),
    ).resolves.toEqual({ company: true, user: true });
    expect(execute).toHaveBeenCalledWith({ input, requestContext });
  });
});

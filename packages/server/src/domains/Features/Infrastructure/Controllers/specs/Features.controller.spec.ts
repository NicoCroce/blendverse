import { RequestContext } from '@server/Application';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// El mapa de códigos de la plantilla está vacío: se simula uno para validar el input.
vi.mock('../../../Domain/Features.constants', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../../../Domain/Features.constants')
  >()),
  isFeatureCode: (value: string) => value === 'demo',
}));

vi.mock('@server/Infrastructure', async () => {
  const { router, protectedProcedure } =
    await import('@server/Infrastructure/trpc/TrpcInstance.js');
  return { router, protectedProcedure };
});

vi.mock('@server/Infrastructure/utils/JWT', () => ({
  generateToken: vi.fn(() => 'signed-token'),
  verifyToken: vi.fn(() => ({ id: 1, ownerId: 10 })),
}));

vi.mock('@server/Infrastructure/utils/pino', () => ({
  loggerContextInput: () => ({ info: vi.fn() }),
  loggerContext: () => ({ info: vi.fn(), error: vi.fn() }),
  logger: { info: vi.fn(), error: vi.fn() },
}));

import { router } from '@server/Infrastructure';
import { FeaturesController } from '../Features.controller';

const service = {
  getFeatureEmployees: vi.fn().mockResolvedValue([]),
  setFeatureEmployees: vi.fn().mockResolvedValue({ updated: 1 }),
  isFeatureEnabled: vi.fn().mockResolvedValue({ company: true, user: false }),
};

const controller = new FeaturesController(service as never);

const caller = router({
  getEmployees: controller.getFeatureEmployees(),
  setEmployees: controller.setFeatureEmployees(),
  isEnabled: controller.isFeatureEnabled(),
}).createCaller({
  cookies: { auth_token: 'valid-token' },
  res: {} as never,
  requestContext: new RequestContext(1, 'req-1', 10),
} as never);

describe('FeaturesController', () => {
  beforeEach(() => vi.clearAllMocks());

  it('passes the verified owner to the service', async () => {
    await caller.getEmployees({ feature: 'demo' });

    const [{ requestContext }] = service.getFeatureEmployees.mock.calls[0];
    expect(requestContext.values.ownerId).toBe(10);
  });

  it('updates the employees', async () => {
    await expect(
      caller.setEmployees({ feature: 'demo', userIds: [2], enabled: false }),
    ).resolves.toEqual({ updated: 1 });
  });

  it('answers whether the feature is enabled', async () => {
    await expect(caller.isEnabled({ feature: 'demo' })).resolves.toEqual({
      company: true,
      user: false,
    });
  });

  it('rejects an empty list of users', async () => {
    await expect(
      caller.setEmployees({ feature: 'demo', userIds: [], enabled: false }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(service.setFeatureEmployees).not.toHaveBeenCalled();
  });

  it('rejects an unknown feature code', async () => {
    await expect(
      caller.getEmployees({ feature: 'otra' }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(service.getFeatureEmployees).not.toHaveBeenCalled();
  });

  it('does not accept a client-provided owner', async () => {
    await caller.getEmployees({
      feature: 'demo',
      id_propietario: 99,
    } as never);

    const [{ input }] = service.getFeatureEmployees.mock.calls[0];
    expect(input).not.toHaveProperty('id_propietario');
  });
});

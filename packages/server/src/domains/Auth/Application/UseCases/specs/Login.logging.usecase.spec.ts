import { RequestContext } from '@server/Application';
import { describe, expect, it, vi } from 'vitest';
import { Login } from '../Login.usecase';

const { logged } = vi.hoisted(() => ({ logged: [] as unknown[] }));

vi.mock('@server/Infrastructure/utils/pino', () => ({
  loggerContextInput: (_context: unknown, input: unknown) => {
    logged.push(input);
    return { info: vi.fn() };
  },
  loggerContext: () => ({ info: vi.fn(), error: vi.fn() }),
  logger: { info: vi.fn(), error: vi.fn() },
}));

describe('Login: registros', () => {
  it('logs the e-mail but never the password', async () => {
    const login = new Login(
      { execute: vi.fn().mockRejectedValue(new Error('stop')) } as never,
      {} as never,
      {} as never,
    );

    await login
      .execute({
        input: { mail: 'ana@example.com', password: 'secreta-123' },
        requestContext: new RequestContext(0, 'req-test', 0),
      })
      .catch(() => undefined);

    expect(logged).toEqual([{ mail: 'ana@example.com' }]);
  });
});

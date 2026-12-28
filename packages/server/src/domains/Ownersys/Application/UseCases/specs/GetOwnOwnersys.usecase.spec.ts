import { RequestContext } from '@server/Application';
import { describe, expect, it, vi } from 'vitest';
import { GetOwnOwnersys } from '../GetOwnOwnersys.usecase';

const requestContext = new RequestContext(1, 'req-1', 10);

describe('GetOwnOwnersys', () => {
  it('devuelve los datos de la empresa de la sesión', async () => {
    const owner = { values: { id: 10 } };
    const getOwnersys = { execute: vi.fn().mockResolvedValue(owner) };

    await expect(
      new GetOwnOwnersys(getOwnersys as never).execute({
        input: 10,
        requestContext,
      }),
    ).resolves.toBe(owner);
  });

  it('responde 404 para otra empresa sin consultarla', async () => {
    const getOwnersys = { execute: vi.fn() };

    await expect(
      new GetOwnOwnersys(getOwnersys as never).execute({
        input: 99,
        requestContext,
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(getOwnersys.execute).not.toHaveBeenCalled();
  });
});

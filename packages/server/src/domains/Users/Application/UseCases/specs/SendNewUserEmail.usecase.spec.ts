import { describe, expect, it, vi } from 'vitest';
import { RequestContext } from '@server/Application';

vi.mock('@server/Infrastructure/utils/Email', () => ({
  MailNotificationService: class {},
  emailTemplates: {
    newUserRegistration: vi.fn(() => ({ subject: 'Hola', html: '<p></p>' })),
  },
}));
vi.mock('@server/Infrastructure/utils/pino', () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}));

import { SendNewUserEmail } from '../SendNewUserEmail.usecase';

const requestContext = new RequestContext(1, 'req-1', 10);
const input = { name: 'Ana', mail: 'ana@mail.com' };

describe('SendNewUserEmail', () => {
  it('envía el mail de bienvenida al usuario', async () => {
    const mail = { send: vi.fn().mockResolvedValue({}) };
    await new SendNewUserEmail(mail as never).execute({
      input,
      requestContext,
    });
    expect(mail.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'ana@mail.com' }),
    );
  });

  it('no lanza si el envío falla', async () => {
    const mail = { send: vi.fn().mockRejectedValue(new Error('SMTP caído')) };
    await expect(
      new SendNewUserEmail(mail as never).execute({ input, requestContext }),
    ).resolves.toBeUndefined();
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@server/Infrastructure/utils/pino', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));
vi.mock('../EmailSender', () => ({ EmailSender: vi.fn() }));

import { EmailSender } from '../EmailSender';
import { MailNotificationService } from '../MailNotification.service';

const template = { subject: 'Asunto', html: '<p>hi</p>' };
const info = {
  accepted: ['a@x.com'],
  rejected: [],
  messageId: 'id-1',
  response: '250 OK',
};

describe('MailNotificationService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('send delega en EmailSender con subject/html del template', async () => {
    vi.mocked(EmailSender).mockResolvedValue(info as never);
    const res = await new MailNotificationService().send({
      to: 'a@x.com',
      template,
    });
    expect(EmailSender).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'a@x.com',
        subject: 'Asunto',
        html: '<p>hi</p>',
      }),
    );
    expect(res).toEqual({ email: 'a@x.com', ...info });
  });

  it('send propaga el error del EmailSender', async () => {
    vi.mocked(EmailSender).mockRejectedValue(new Error('smtp down'));
    await expect(
      new MailNotificationService().send({ to: 'a@x.com', template }),
    ).rejects.toThrow('smtp down');
  });

  it('sendBatch continúa ante fallos y acumula errores', async () => {
    vi.mocked(EmailSender)
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValueOnce(info as never);
    const { results, errors } = await new MailNotificationService().sendBatch([
      { to: 'b@x.com', template },
      { to: 'a@x.com', template },
    ]);
    expect(results).toHaveLength(1);
    expect(errors).toHaveLength(1);
  });
});

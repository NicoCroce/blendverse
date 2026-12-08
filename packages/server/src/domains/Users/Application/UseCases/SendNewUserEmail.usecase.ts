import { IUseCase } from '@server/Application';
import {
  MailNotificationService,
  emailTemplates,
} from '@server/Infrastructure/utils/Email';
import { logger } from '@server/Infrastructure/utils/pino';
import { ISendNewUserEmail } from '../users.types';

/** Envía el mail de bienvenida. Si falla, lo registra y no interrumpe el alta. */
export class SendNewUserEmail implements IUseCase<void> {
  constructor(
    private readonly mailNotificationService: MailNotificationService,
  ) {}

  async execute({ input: { name, mail } }: ISendNewUserEmail): Promise<void> {
    try {
      await this.mailNotificationService.send({
        to: mail,
        template: emailTemplates.newUserRegistration({
          userName: name,
          userEmail: mail,
        }),
      });
      logger.info(`Email de bienvenida enviado a ${mail}`);
    } catch (error) {
      logger.error(error, `Error al enviar email de bienvenida a ${mail}`);
    }
  }
}

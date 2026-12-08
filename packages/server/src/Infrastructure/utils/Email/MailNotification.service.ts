import { logger } from '@server/Infrastructure/utils/pino';
import { EmailSender } from './EmailSender';
import type { MailAttachment } from './EmailSender';
import type { EmailTemplateResult } from './Templates/types';

export interface SendMailParams {
  /** Destinatario(s). */
  to: string | string[];
  /** Resultado de un template (`emailTemplates.<caso>(data)`). */
  template: EmailTemplateResult;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: MailAttachment[];
  from?: string;
}

export interface MailSendResult {
  email: string;
  accepted: string[];
  rejected: string[];
  messageId: string;
  response: string;
}

export class MailNotificationService {
  /** Envía un mail renderizado con un template. Lanza si el envío falla. */
  async send({
    to,
    template,
    cc,
    bcc,
    attachments,
    from,
  }: SendMailParams): Promise<MailSendResult> {
    const info = await EmailSender({
      to,
      cc,
      bcc,
      attachments,
      from,
      subject: template.subject,
      html: template.html,
    });

    return {
      email: Array.isArray(to) ? to.join(', ') : to,
      accepted: (info.accepted ?? []) as string[],
      rejected: (info.rejected ?? []) as string[],
      messageId: info.messageId,
      response: info.response,
    };
  }

  /**
   * Envía varios mails sin detenerse ante un fallo: acumula resultados y errores.
   */
  async sendBatch(
    items: SendMailParams[],
  ): Promise<{ results: MailSendResult[]; errors: Error[] }> {
    const results: MailSendResult[] = [];
    const errors: Error[] = [];

    for (const item of items) {
      try {
        results.push(await this.send(item));
      } catch (error) {
        errors.push(error as Error);
        logger.error(
          { err: error, to: item.to },
          'MailNotificationService: fallo en envío por lote, continúa con el siguiente',
        );
      }
    }

    return { results, errors };
  }
}

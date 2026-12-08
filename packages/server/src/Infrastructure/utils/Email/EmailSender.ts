import nodemailer from 'nodemailer';
import type { SendMailOptions } from 'nodemailer';
import { logger } from '@server/Infrastructure/utils/pino';
import { loadSmtpConfig } from './Config/smtp.config';

export interface MailAttachment {
  filename: string;
  path?: string;
  content?: string | Buffer;
  contentType?: string;
}

export interface SendEmailProps {
  to: string | string[];
  subject: string;
  /** Cuerpo HTML del mail. */
  html?: string;
  /** Cuerpo texto plano (si falta, se deriva del HTML). */
  text?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: MailAttachment[];
  /** Remitente. Por defecto, EMAIL_SMTPUSER (con EMAIL_FROM_NAME si existe). */
  from?: string;
}

const htmlToText = (html: string): string =>
  html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Envía un mail por SMTP (nodemailer). La configuración sale del entorno.
 * Lanza si falta configuración o si el envío falla.
 */
export const EmailSender = async ({
  to,
  subject,
  html,
  text,
  cc,
  bcc,
  attachments,
  from,
}: SendEmailProps) => {
  const { host, port, secure, user, pass, fromName } = loadSmtpConfig();

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' },
    connectionTimeout: 30000,
    greetingTimeout: 30000,
    socketTimeout: 30000,
  });

  const mailOptions: SendMailOptions = {
    from: from ?? (fromName ? `"${fromName}" <${user}>` : user),
    to,
    cc,
    bcc,
    subject,
    html,
    text: text ?? (html ? htmlToText(html) : undefined),
    attachments,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    logger.info(
      { messageId: info.messageId, to, subject },
      'Email enviado con éxito',
    );
    if (info.rejected && info.rejected.length > 0) {
      logger.warn(
        { rejected: info.rejected },
        'Algunos destinatarios fueron rechazados',
      );
    }
    return info;
  } catch (error) {
    logger.error({ err: error, to, subject }, 'Error al enviar el email');
    throw error;
  }
};

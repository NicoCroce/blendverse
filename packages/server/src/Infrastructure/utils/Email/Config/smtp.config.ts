/**
 * Configuración SMTP para el envío de emails.
 * Lee las variables de entorno EMAIL_* y valida que las críticas existan.
 */

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  /** Nombre visible del remitente (EMAIL_FROM_NAME, opcional). */
  fromName?: string;
}

/**
 * Carga y valida la configuración SMTP desde el entorno.
 * Lanza error si faltan EMAIL_SMTPSERVER, EMAIL_SMTPUSER o EMAIL_SMTPPASSWORD.
 */
export const loadSmtpConfig = (): SmtpConfig => {
  const host = process.env.EMAIL_SMTPSERVER;
  const port = Number(process.env.EMAIL_SMTPPORT) || 587;
  const user = process.env.EMAIL_SMTPUSER;
  const pass = process.env.EMAIL_SMTPPASSWORD;

  const missing = [
    !host && 'EMAIL_SMTPSERVER',
    !user && 'EMAIL_SMTPUSER',
    !pass && 'EMAIL_SMTPPASSWORD',
  ].filter(Boolean);

  if (!host || !user || !pass) {
    throw new Error(
      `Variables de entorno SMTP no configuradas: ${missing.join(', ')}`,
    );
  }

  return {
    host,
    port,
    secure: port === 465,
    user,
    pass,
    fromName: process.env.EMAIL_FROM_NAME || undefined,
  };
};

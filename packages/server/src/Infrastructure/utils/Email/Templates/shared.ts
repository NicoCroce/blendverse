/**
 * Helpers compartidos por los templates de email (layout base).
 */

const FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/** URL base de la aplicación cliente, usada para links del footer. */
export const getAppUrl = (): string => process.env.URL_CLIENT || '#';

/** Escapa HTML para interpolar texto de usuario de forma segura. */
export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Pie de página estándar de todos los mails. */
export const emailFooter = (): string => `
  <div style="padding-top: 24px; border-top: 1px solid #e5e7eb; text-align: center;">
    <p style="margin: 0; color: #71717a; font-size: 13px; line-height: 1.5;">
      Este mail fue enviado de forma automática por
      <a href="${escapeHtml(getAppUrl())}" target="_blank" rel="nofollow" style="color: #18181b; text-decoration: underline;">el sistema</a>.
    </p>
    <p style="margin: 8px 0 0 0; color: #a1a1aa; font-size: 12px;">Por favor, no respondas a este correo.</p>
  </div>`;

/** Botón de acción (call to action). */
export const renderButton = (label: string, url: string): string => `
  <div style="margin: 24px 0; text-align: center;">
    <a href="${escapeHtml(url)}" target="_blank" rel="nofollow" style="display: inline-block; background-color: #18181b; color: #ffffff; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">${escapeHtml(label)}</a>
  </div>`;

/** Layout base: contenedor + título + contenido + footer. */
export const renderLayout = (title: string, content: string): string => `
<div style="font-family: ${FONT_FAMILY}; max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 32px 24px;">
  <h1 style="margin: 0 0 24px 0; font-size: 26px; font-weight: 700; color: #09090b; letter-spacing: -0.025em;">${escapeHtml(title)}</h1>
  ${content}
  ${emailFooter()}
</div>`;

/** Párrafo estándar. `html` se inserta sin escapar: escapar antes si es input. */
export const renderParagraph = (html: string): string =>
  `<p style="margin: 0 0 16px 0; color: #52525b; font-size: 15px; line-height: 1.6;">${html}</p>`;

import {
  escapeHtml,
  getAppUrl,
  renderButton,
  renderLayout,
  renderParagraph,
} from './shared';
import type { EmailTemplateResult, INewUserRegistration } from './types';

/** Mail de bienvenida al registrar un usuario. */
export const newUserRegistration = ({
  userName,
  userEmail,
}: INewUserRegistration): EmailTemplateResult => ({
  subject: 'Bienvenido - Acceso registrado',
  html: renderLayout(
    '¡Bienvenido!',
    `${renderParagraph(`Hola <strong>${escapeHtml(userName)}</strong>, tu cuenta fue creada exitosamente.`)}
     ${renderParagraph(`<strong>Usuario:</strong> ${escapeHtml(userEmail)}<br /><strong>Contraseña:</strong> la que te proporcionó el administrador.`)}
     ${renderParagraph('Por seguridad, <strong>deberás cambiar tu contraseña</strong> en tu primer inicio de sesión.')}
     ${renderButton('Acceder', getAppUrl())}`,
  ),
});

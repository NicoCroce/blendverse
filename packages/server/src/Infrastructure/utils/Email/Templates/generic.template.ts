import {
  escapeHtml,
  renderButton,
  renderLayout,
  renderParagraph,
} from './shared';
import type { EmailTemplateResult, IGenericEmail } from './types';

/** Template genérico: título + cuerpo + botón opcional. */
export const generic = ({
  subject,
  title,
  body,
  button,
}: IGenericEmail): EmailTemplateResult => ({
  subject,
  html: renderLayout(
    title,
    `${renderParagraph(escapeHtml(body).replace(/\n/g, '<br />'))}${
      button ? renderButton(button.label, button.url) : ''
    }`,
  ),
});

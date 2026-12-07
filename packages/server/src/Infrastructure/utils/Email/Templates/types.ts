/**
 * Tipos de los templates de email.
 * Cada template es una función pura `(data) => { subject, html }`.
 */

export interface EmailTemplateResult {
  subject: string;
  html: string;
}

export interface IGenericEmail {
  subject: string;
  title: string;
  /** Texto del cuerpo. Los saltos de línea se respetan. */
  body: string;
  /** Botón opcional de acción. */
  button?: { label: string; url: string };
}

export interface INewUserRegistration {
  userName: string;
  userEmail: string;
}

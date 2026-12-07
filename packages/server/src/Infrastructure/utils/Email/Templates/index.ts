import { generic } from './generic.template';
import { newUserRegistration } from './newUserRegistration.template';

export * from './types';
export * from './shared';
export * from './generic.template';
export * from './newUserRegistration.template';

/** Registro de templates por caso de email. */
export const emailTemplates = {
  generic,
  newUserRegistration,
};

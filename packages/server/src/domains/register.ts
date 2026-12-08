import { userApp } from './Users';
import { authApp } from './Auth';
import { permissionsApp } from './Permissions';
import { ownersysApp } from './Ownersys';
import { userprofileApp } from './Userprofiles';
import { themeApp } from './Themes';
import { featuresApp } from './Features';
// @gen:imports (no borrar: lo usa pnpm gen)

export const registerDomains = () => ({
  ...ownersysApp,
  ...authApp,
  ...userApp,
  ...permissionsApp,
  ...userprofileApp,
  ...themeApp,
  ...featuresApp,
  // @gen:domains (no borrar: lo usa pnpm gen)
});

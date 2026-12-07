import type { FeatureCode } from '@server/domains/Features/Domain/Features.constants';

/**
 * Permisos que dependen de una funcionalidad de la empresa.
 *
 * Si un permiso está mapeado y el usuario no tiene la funcionalidad habilitada
 * (la empresa no la tiene o el usuario tiene una excepción), `GetPermissionsByUser`
 * lo omite. Los permisos que no figuran acá no se filtran.
 *
 * Vacío por defecto. Para agregar uno, declarar el código en `FEATURE_CODES`
 * (Features.constants.ts) y mapear acá el código del permiso:
 *
 * @example
 * export const PERMISSION_FEATURES: Record<string, FeatureCode> = {
 *   'reports-access': FEATURE_CODES.REPORTS,
 * };
 */
export const PERMISSION_FEATURES: Record<string, FeatureCode> = {};

/** Funcionalidad de la que depende un permiso, o `undefined` si no depende de ninguna. */
export const getPermissionFeature = (
  permission: string,
): FeatureCode | undefined =>
  Object.prototype.hasOwnProperty.call(PERMISSION_FEATURES, permission)
    ? PERMISSION_FEATURES[permission]
    : undefined;

/**
 * Códigos de funcionalidad.
 * Fuente de verdad: columna `codigo` de la tabla `Funcionalidades`.
 *
 * Vacío por defecto: cada proyecto que parte de esta plantilla agrega los suyos
 * y los inserta en `Funcionalidades` (el SQL de la plantilla no inserta ninguno).
 *
 * @example
 * export const FEATURE_CODES = {
 *   REPORTS: 'reportes',
 * } as const;
 */
export const FEATURE_CODES = {} as const;

/** Código de funcionalidad (valor de `FEATURE_CODES` en runtime). */
export type FeatureCode = string;

export const isFeatureCode = (value: string): value is FeatureCode =>
  (Object.values(FEATURE_CODES) as string[]).includes(value);

/**
 * Permiso que habilita administrar las funcionalidades de la empresa
 * (listar y setear excepciones por empleado). Debe existir en `permisos`
 * y estar asignado a los roles administradores.
 */
export const FEATURES_ADMIN_PERMISSION = 'features-admin';

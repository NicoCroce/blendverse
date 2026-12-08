import { IRequestContext } from '@server/Application';
import { z } from 'zod';
import { FeatureCode, isFeatureCode } from '../Domain/Features.constants';

/** Solo acepta códigos declarados en `FEATURE_CODES`. */
const FeatureSchema = z
  .string()
  .refine(isFeatureCode, { message: 'Funcionalidad inválida' });

export const IsFeatureEnabledInputSchema = z.object({
  feature: FeatureSchema,
});

export const GetFeatureEmployeesInputSchema = z.object({
  feature: FeatureSchema,
  search: z.string().optional(),
});

export const SetFeatureEmployeesInputSchema = z.object({
  feature: FeatureSchema,
  userIds: z.array(z.number().int().positive()).min(1),
  enabled: z.boolean(),
});

export type IIsCompanyFeatureEnabled = IRequestContext & {
  input: { feature: FeatureCode };
};

export type IIsUserFeatureEnabled = IRequestContext & {
  input: { feature: FeatureCode; userId: number };
};

export type IIsFeatureEnabled = IRequestContext & {
  input: z.infer<typeof IsFeatureEnabledInputSchema>;
};

export interface IIsFeatureEnabledResponse {
  /** La empresa del contexto tiene la funcionalidad. */
  company: boolean;
  /** El usuario del contexto la tiene (empresa habilitada y sin excepción). */
  user: boolean;
}

export type IGetFeatureEmployees = IRequestContext & {
  input: z.infer<typeof GetFeatureEmployeesInputSchema>;
};

export type ISetFeatureEmployees = IRequestContext & {
  input: z.infer<typeof SetFeatureEmployeesInputSchema>;
};

export interface ISetFeatureEmployeesResponse {
  updated: number;
}

export type IGetManageableCompanyFeatureId = IRequestContext & {
  input: { feature: FeatureCode };
};

import { IRequestContext } from '@server/Application';
import { FeatureCode } from './Features.constants';

export interface IFeatureEmployee {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  enabled: boolean;
}

// El tenant siempre sale de requestContext.values.ownerId: nunca del cliente.
export interface IGetCompanyFeatureIdRepository extends IRequestContext {
  feature: FeatureCode;
}

export interface IIsUserFeatureDisabledRepository extends IRequestContext {
  userId: number;
  companyFeatureId: number;
}

export interface IGetFeatureEmployeesRepository extends IRequestContext {
  companyFeatureId: number;
  search?: string;
}

export interface IGetCompanyUserIdsRepository extends IRequestContext {
  userIds: number[];
}

export interface ISetUsersFeatureStateRepository extends IRequestContext {
  companyFeatureId: number;
  userIds: number[];
  enabled: boolean;
}

import { FeatureEmployee } from './FeatureEmployee.entity';
import {
  IGetCompanyFeatureIdRepository,
  IGetCompanyUserIdsRepository,
  IGetFeatureEmployeesRepository,
  IIsUserFeatureDisabledRepository,
  ISetUsersFeatureStateRepository,
} from './Features.types';

export interface FeaturesRepository {
  /**
   * Id del vínculo activo entre la empresa del contexto y la funcionalidad,
   * o `null` si la empresa no la tiene.
   */
  getCompanyFeatureId(
    params: IGetCompanyFeatureIdRepository,
  ): Promise<number | null>;
  /** `true` si el usuario tiene una excepción activa que lo deshabilita. */
  isUserFeatureDisabled(
    params: IIsUserFeatureDisabledRepository,
  ): Promise<boolean>;
  getFeatureEmployees(
    params: IGetFeatureEmployeesRepository,
  ): Promise<FeatureEmployee[]>;
  /** Filtra los ids que pertenecen a la empresa del contexto. */
  getCompanyUserIds(params: IGetCompanyUserIdsRepository): Promise<number[]>;
  setUsersFeatureState(params: ISetUsersFeatureStateRepository): Promise<void>;
}

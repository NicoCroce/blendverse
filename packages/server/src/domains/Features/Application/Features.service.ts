import { executeUseCase } from '@server/Application';
import { IFeatureEmployee } from '../Domain';
import {
  GetFeatureEmployees,
  IsFeatureEnabled,
  SetFeatureEmployees,
} from './UseCases';
import {
  IGetFeatureEmployees,
  IIsFeatureEnabled,
  IIsFeatureEnabledResponse,
  ISetFeatureEmployees,
  ISetFeatureEmployeesResponse,
} from './features.types';

export class FeaturesService {
  constructor(
    private readonly _getFeatureEmployees: GetFeatureEmployees,
    private readonly _setFeatureEmployees: SetFeatureEmployees,
    private readonly _isFeatureEnabled: IsFeatureEnabled,
  ) {}

  async getFeatureEmployees({
    input,
    requestContext,
  }: IGetFeatureEmployees): Promise<IFeatureEmployee[]> {
    const employees = await executeUseCase({
      useCase: this._getFeatureEmployees,
      input,
      requestContext,
    });

    return employees.map((employee) => employee.values);
  }

  setFeatureEmployees({
    input,
    requestContext,
  }: ISetFeatureEmployees): Promise<ISetFeatureEmployeesResponse> {
    return executeUseCase({
      useCase: this._setFeatureEmployees,
      input,
      requestContext,
    });
  }

  isFeatureEnabled({
    input,
    requestContext,
  }: IIsFeatureEnabled): Promise<IIsFeatureEnabledResponse> {
    return executeUseCase({
      useCase: this._isFeatureEnabled,
      input,
      requestContext,
    });
  }
}

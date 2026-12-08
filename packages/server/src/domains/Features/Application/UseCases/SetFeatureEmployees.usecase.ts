import { IUseCase } from '@server/Application';
import { FeaturesRepository } from '../../Domain/Features.repository';
import {
  ISetFeatureEmployees,
  ISetFeatureEmployeesResponse,
} from '../features.types';
import { GetManageableCompanyFeatureId } from './GetManageableCompanyFeatureId.usecase';

export class SetFeatureEmployees implements IUseCase<ISetFeatureEmployeesResponse> {
  constructor(
    private readonly featuresRepository: FeaturesRepository,
    private readonly _getManageableCompanyFeatureId: GetManageableCompanyFeatureId,
  ) {}

  async execute({
    input: { feature, userIds, enabled },
    requestContext,
  }: ISetFeatureEmployees): Promise<ISetFeatureEmployeesResponse> {
    const companyFeatureId = await this._getManageableCompanyFeatureId.execute({
      input: { feature },
      requestContext,
    });

    // Solo se escriben usuarios de la empresa del contexto (previene IDOR).
    const companyUserIds = await this.featuresRepository.getCompanyUserIds({
      userIds,
      requestContext,
    });

    if (!companyUserIds.length) return { updated: 0 };

    await this.featuresRepository.setUsersFeatureState({
      companyFeatureId,
      userIds: companyUserIds,
      enabled,
      requestContext,
    });

    return { updated: companyUserIds.length };
  }
}

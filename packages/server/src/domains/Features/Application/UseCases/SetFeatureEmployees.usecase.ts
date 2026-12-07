import { IUseCase } from '@server/Application';
import { GetPermissionsByUser } from '@server/domains/Permissions/Application/UseCases/GetPermissionsByUser.usecase';
import { FeaturesRepository } from '../../Domain/Features.repository';
import {
  ISetFeatureEmployees,
  ISetFeatureEmployeesResponse,
} from '../features.types';
import { getManageableCompanyFeatureId } from '../getManageableCompanyFeatureId';

export class SetFeatureEmployees implements IUseCase<ISetFeatureEmployeesResponse> {
  constructor(
    private readonly featuresRepository: FeaturesRepository,
    private readonly _getPermissionsByUser: GetPermissionsByUser,
  ) {}

  async execute({
    input: { feature, userIds, enabled },
    requestContext,
  }: ISetFeatureEmployees): Promise<ISetFeatureEmployeesResponse> {
    const companyFeatureId = await getManageableCompanyFeatureId({
      feature,
      requestContext,
      featuresRepository: this.featuresRepository,
      getPermissionsByUser: this._getPermissionsByUser,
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

import { IUseCase } from '@server/Application';
import { GetPermissionsByUser } from '@server/domains/Permissions/Application/UseCases/GetPermissionsByUser.usecase';
import { FeatureEmployee } from '../../Domain/FeatureEmployee.entity';
import { FeaturesRepository } from '../../Domain/Features.repository';
import { IGetFeatureEmployees } from '../features.types';
import { getManageableCompanyFeatureId } from '../getManageableCompanyFeatureId';

export class GetFeatureEmployees implements IUseCase<FeatureEmployee[]> {
  constructor(
    private readonly featuresRepository: FeaturesRepository,
    private readonly _getPermissionsByUser: GetPermissionsByUser,
  ) {}

  async execute({
    input: { feature, search },
    requestContext,
  }: IGetFeatureEmployees): Promise<FeatureEmployee[]> {
    const companyFeatureId = await getManageableCompanyFeatureId({
      feature,
      requestContext,
      featuresRepository: this.featuresRepository,
      getPermissionsByUser: this._getPermissionsByUser,
    });

    return this.featuresRepository.getFeatureEmployees({
      companyFeatureId,
      search: search?.trim(),
      requestContext,
    });
  }
}

import { IUseCase } from '@server/Application';
import { FeatureEmployee } from '../../Domain/FeatureEmployee.entity';
import { FeaturesRepository } from '../../Domain/Features.repository';
import { IGetFeatureEmployees } from '../features.types';
import { GetManageableCompanyFeatureId } from './GetManageableCompanyFeatureId.usecase';

export class GetFeatureEmployees implements IUseCase<FeatureEmployee[]> {
  constructor(
    private readonly featuresRepository: FeaturesRepository,
    private readonly _getManageableCompanyFeatureId: GetManageableCompanyFeatureId,
  ) {}

  async execute({
    input: { feature, search },
    requestContext,
  }: IGetFeatureEmployees): Promise<FeatureEmployee[]> {
    const companyFeatureId = await this._getManageableCompanyFeatureId.execute({
      input: { feature },
      requestContext,
    });

    return this.featuresRepository.getFeatureEmployees({
      companyFeatureId,
      search: search?.trim(),
      requestContext,
    });
  }
}

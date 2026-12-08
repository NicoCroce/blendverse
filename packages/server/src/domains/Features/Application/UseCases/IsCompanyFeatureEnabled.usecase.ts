import { IUseCase } from '@server/Application';
import { FeaturesRepository } from '../../Domain/Features.repository';
import { IIsCompanyFeatureEnabled } from '../features.types';

export class IsCompanyFeatureEnabled implements IUseCase<boolean> {
  constructor(private readonly featuresRepository: FeaturesRepository) {}

  async execute({
    input: { feature },
    requestContext,
  }: IIsCompanyFeatureEnabled): Promise<boolean> {
    const companyFeatureId = await this.featuresRepository.getCompanyFeatureId({
      feature,
      requestContext,
    });

    return companyFeatureId !== null;
  }
}

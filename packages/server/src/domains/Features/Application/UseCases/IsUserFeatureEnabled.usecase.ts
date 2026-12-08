import { IUseCase } from '@server/Application';
import { FeaturesRepository } from '../../Domain/Features.repository';
import { IIsUserFeatureEnabled } from '../features.types';

/**
 * La funcionalidad de la empresa es la llave maestra: sin ella nadie la tiene.
 * Con ella, todos los usuarios la tienen salvo que exista una excepción que
 * los deshabilite (por eso los empleados nuevos quedan habilitados).
 */
export class IsUserFeatureEnabled implements IUseCase<boolean> {
  constructor(private readonly featuresRepository: FeaturesRepository) {}

  async execute({
    input: { feature, userId },
    requestContext,
  }: IIsUserFeatureEnabled): Promise<boolean> {
    const companyFeatureId = await this.featuresRepository.getCompanyFeatureId({
      feature,
      requestContext,
    });

    if (companyFeatureId === null) return false;

    const isDisabled = await this.featuresRepository.isUserFeatureDisabled({
      userId,
      companyFeatureId,
      requestContext,
    });

    return !isDisabled;
  }
}

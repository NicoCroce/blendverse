import { AppError, IUseCase } from '@server/Application';
import { GetPermissionsByUser } from '@server/domains/Permissions/Application/UseCases/GetPermissionsByUser.usecase';
import { FEATURES_ADMIN_PERMISSION } from '../../Domain/Features.constants';
import { FeaturesRepository } from '../../Domain/Features.repository';
import { IGetManageableCompanyFeatureId } from '../features.types';

/**
 * Guard común de la administración de funcionalidades: exige que quien llama
 * tenga el permiso `FEATURES_ADMIN_PERMISSION` y que su empresa tenga la
 * funcionalidad. Devuelve el id del vínculo empresa-funcionalidad.
 */
export class GetManageableCompanyFeatureId implements IUseCase<number> {
  constructor(
    private readonly featuresRepository: FeaturesRepository,
    private readonly _getPermissionsByUser: GetPermissionsByUser,
  ) {}

  async execute({
    input: { feature },
    requestContext,
  }: IGetManageableCompanyFeatureId): Promise<number> {
    const permissions = await this._getPermissionsByUser.execute({
      requestContext,
    });

    if (!permissions.includes(FEATURES_ADMIN_PERMISSION)) {
      throw new AppError(
        'No tienes permiso para administrar funcionalidades',
        403,
        'FORBIDDEN',
      );
    }

    const companyFeatureId = await this.featuresRepository.getCompanyFeatureId({
      feature,
      requestContext,
    });

    if (companyFeatureId === null) {
      throw new AppError(
        'La empresa no tiene habilitada esta funcionalidad',
        403,
        'FORBIDDEN',
      );
    }

    return companyFeatureId;
  }
}

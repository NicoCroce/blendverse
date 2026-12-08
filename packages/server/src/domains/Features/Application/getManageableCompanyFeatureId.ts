import { AppError, RequestContext } from '@server/Application';
import { GetPermissionsByUser } from '@server/domains/Permissions/Application/UseCases/GetPermissionsByUser.usecase';
import {
  FEATURES_ADMIN_PERMISSION,
  FeatureCode,
} from '../Domain/Features.constants';
import { FeaturesRepository } from '../Domain/Features.repository';

interface IGetManageableCompanyFeatureId {
  feature: FeatureCode;
  requestContext: RequestContext;
  featuresRepository: FeaturesRepository;
  getPermissionsByUser: GetPermissionsByUser;
}

/**
 * Guard común de la administración de funcionalidades: exige que quien llama
 * tenga el permiso `FEATURES_ADMIN_PERMISSION` y que su empresa tenga la
 * funcionalidad.
 */
export const getManageableCompanyFeatureId = async ({
  feature,
  requestContext,
  featuresRepository,
  getPermissionsByUser,
}: IGetManageableCompanyFeatureId): Promise<number> => {
  const permissions = await getPermissionsByUser.execute({ requestContext });

  if (!permissions.includes(FEATURES_ADMIN_PERMISSION)) {
    throw new AppError(
      'No tienes permiso para administrar funcionalidades',
      403,
      'FORBIDDEN',
    );
  }

  const companyFeatureId = await featuresRepository.getCompanyFeatureId({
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
};

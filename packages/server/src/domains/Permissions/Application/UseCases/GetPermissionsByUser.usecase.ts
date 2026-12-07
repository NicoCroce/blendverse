import { IUseCase } from '@server/Application';
import { IsUserFeatureEnabled } from '@server/domains/Features/Application/UseCases/IsUserFeatureEnabled.usecase';
import { PermissionsRepository } from '../../Domain';
import { getPermissionFeature } from '../../Domain/Permissions.constants';
import { IGetPermissionsByUser } from '../permissions.types';

export class GetPermissionsByUser implements IUseCase<string[]> {
  constructor(
    private permissionsRepository: PermissionsRepository,
    private readonly _isUserFeatureEnabled: IsUserFeatureEnabled,
  ) {}

  /**
   * Permisos de los roles, sin los que dependen de una funcionalidad que el
   * usuario no tiene habilitada (ver `PERMISSION_FEATURES`). Sin permisos
   * mapeados no consulta funcionalidades.
   */
  async execute({ requestContext }: IGetPermissionsByUser): Promise<string[]> {
    const permissions = await this.permissionsRepository.getPermissionsByUser({
      requestContext,
    });

    const features = new Set(
      permissions
        .map((permission) => getPermissionFeature(permission))
        .filter((feature) => feature !== undefined),
    );

    if (!features.size) return permissions;

    const enabledEntries = await Promise.all(
      [...features].map(
        async (feature) =>
          [
            feature,
            await this._isUserFeatureEnabled.execute({
              input: { feature, userId: requestContext.values.userId },
              requestContext,
            }),
          ] as const,
      ),
    );
    const enabled = new Map(enabledEntries);

    return permissions.filter((permission) => {
      const feature = getPermissionFeature(permission);
      return feature === undefined || enabled.get(feature) === true;
    });
  }
}

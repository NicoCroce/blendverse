import { Op, WhereOptions } from 'sequelize';
import { AppError, RequestContext } from '@server/Application';
import { UserModel } from '@server/domains/Users/Infrastructure/Database/Users.model';
import { TenantAwareRepository } from '@server/Infrastructure/Database/TenantAwareRepository';
import {
  FeatureEmployee,
  FeaturesRepository,
  IGetCompanyFeatureIdRepository,
  IGetCompanyUserIdsRepository,
  IGetFeatureEmployeesRepository,
  IIsUserFeatureDisabledRepository,
  ISetUsersFeatureStateRepository,
} from '../../Domain';
import { CompanyFeaturesModel } from './CompanyFeatures.model';
import { FeaturesModel } from './Features.model';
import { UserFeaturesModel } from './UserFeatures.model';

export class FeaturesRepositoryImplementation
  extends TenantAwareRepository
  implements FeaturesRepository
{
  /**
   * `Usuarios_funcionalidades` no tiene id_propietario: se verifica que el
   * vínculo empresa-funcionalidad pertenezca al tenant del request (IDOR).
   */
  private async assertCompanyFeatureInTenant(
    companyFeatureId: number,
    requestContext: RequestContext,
  ): Promise<void> {
    const ownerId = this.requireOwnerId(requestContext);

    const companyFeature = await CompanyFeaturesModel.findOne({
      attributes: ['id'],
      where: { id: companyFeatureId, id_propietario: ownerId },
    });

    if (!companyFeature) {
      throw new AppError('Record not found', 404, 'NOT_FOUND');
    }
  }

  async getCompanyFeatureId({
    feature,
    requestContext,
  }: IGetCompanyFeatureIdRepository): Promise<number | null> {
    const ownerId = this.requireOwnerId(requestContext);

    const companyFeature = await CompanyFeaturesModel.findOne({
      attributes: ['id'],
      where: { id_propietario: ownerId },
      include: [
        {
          model: FeaturesModel,
          as: 'Feature',
          where: { codigo: feature },
          attributes: [],
          required: true,
        },
      ],
    });

    return companyFeature?.id ?? null;
  }

  async isUserFeatureDisabled({
    userId,
    companyFeatureId,
    requestContext,
  }: IIsUserFeatureDisabledRepository): Promise<boolean> {
    await this.assertCompanyFeatureInTenant(companyFeatureId, requestContext);

    const exception = await UserFeaturesModel.findOne({
      attributes: ['id'],
      where: {
        id_usuario: userId,
        id_propietario_funcionalidad: companyFeatureId,
        habilitado: false,
      },
    });

    return exception !== null;
  }

  async getFeatureEmployees({
    companyFeatureId,
    search,
    requestContext,
  }: IGetFeatureEmployeesRepository): Promise<FeatureEmployee[]> {
    await this.assertCompanyFeatureInTenant(companyFeatureId, requestContext);
    const ownerId = this.requireOwnerId(requestContext);

    const where: WhereOptions = {
      id_propietario: ownerId,
      ...(search && {
        [Op.or]: [
          { nombre: { [Op.like]: `%${search}%` } },
          { apellido: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } },
        ],
      }),
    };

    const users = await UserModel.findAll({
      attributes: ['id', 'nombre', 'apellido', 'email'],
      where,
      include: [
        {
          model: UserFeaturesModel,
          as: 'UserFeatures',
          attributes: ['id'],
          where: {
            id_propietario_funcionalidad: companyFeatureId,
            habilitado: false,
          },
          required: false,
        },
      ],
      order: [
        ['apellido', 'ASC'],
        ['nombre', 'ASC'],
      ],
    });

    return users.map((user) => {
      const exceptions = user.get('UserFeatures') as unknown[] | undefined;

      return FeatureEmployee.create({
        id: user.id,
        nombre: user.nombre,
        apellido: user.apellido,
        email: user.email,
        enabled: !exceptions?.length,
      });
    });
  }

  async getCompanyUserIds({
    userIds,
    requestContext,
  }: IGetCompanyUserIdsRepository): Promise<number[]> {
    const ownerId = this.requireOwnerId(requestContext);

    const users = await UserModel.findAll({
      attributes: ['id'],
      where: { id: { [Op.in]: userIds }, id_propietario: ownerId },
    });

    return users.map((user) => user.id);
  }

  /**
   * Upsert sobre la clave única (id_usuario, id_propietario_funcionalidad):
   * actualiza la excepción existente y restaura las eliminadas lógicamente.
   */
  async setUsersFeatureState({
    companyFeatureId,
    userIds,
    enabled,
    requestContext,
  }: ISetUsersFeatureStateRepository): Promise<void> {
    await this.assertCompanyFeatureInTenant(companyFeatureId, requestContext);

    await UserFeaturesModel.bulkCreate(
      userIds.map((userId) => ({
        id_usuario: userId,
        id_propietario_funcionalidad: companyFeatureId,
        habilitado: enabled,
        deletedAt: null,
      })),
      { updateOnDuplicate: ['habilitado', 'deletedAt', 'updatedAt'] },
    );
  }
}

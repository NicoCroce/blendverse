/* eslint-disable @typescript-eslint/no-unused-vars */
import { Op } from 'sequelize';
import { AppError, RequestContext } from '@server/Application';
import { TenantAwareRepository } from '@server/Infrastructure/Database/TenantAwareRepository';
import { UserModel } from '@server/domains/Users/Infrastructure/Database/Users.model';
import {
  IAssociateUserToRoleRepository,
  IDissociateUserToRoleRepository,
  IGetPermissionsByUserRepository,
  IGetPermissionsRepository,
  IGetRoleByUserRepository,
  IGetRolesRepository,
  IGetRoleByUserIdRepository,
  IGetRolesByMaxHierarchyRepository,
  Permissions,
  PermissionsRepository,
  Roles,
} from '../../Domain';
import { RolesModel } from './Roles.model';
import { PermissionsModel } from './Permissions.model';
import { Users_RolesModel } from './Users_Roles.model';

export class PermissionsRepositoryImplementation
  extends TenantAwareRepository
  implements PermissionsRepository
{
  /**
   * `usuarios_roles` no tiene id_propietario: se verifica que el usuario
   * pertenezca al tenant del request. Roles y permisos son catálogos globales.
   */
  private async userBelongsToTenant(
    userId: number,
    requestContext?: RequestContext,
  ): Promise<boolean> {
    const ownerId = this.requireOwnerId(requestContext);
    const user = await UserModel.findOne({
      where: { id: userId, id_propietario: ownerId },
    });
    return !!user;
  }

  private async assertUserInTenant(
    userId: number,
    requestContext?: RequestContext,
  ): Promise<void> {
    if (!(await this.userBelongsToTenant(userId, requestContext))) {
      throw new AppError('Record not found', 404, 'NOT_FOUND');
    }
  }

  async getRoles(_params: IGetRolesRepository): Promise<Roles[]> {
    const roles = await RolesModel.findAll();

    return roles.map((rol) =>
      Roles.create({
        name: rol.denominacion,
        description: '',
        permissions: [],
        hierarchy: rol.jerarquia,
      }),
    );
  }

  async getRoleByUserId({
    userId,
    requestContext,
  }: IGetRoleByUserIdRepository): Promise<Roles | null> {
    if (!(await this.userBelongsToTenant(userId, requestContext))) {
      return null;
    }
    const userRole = await Users_RolesModel.findOne({
      where: { id_usuario: userId },
    });

    if (!userRole) {
      return null;
    }

    const roleRecord = await RolesModel.findOne({
      where: { id: userRole.id_rol },
    });

    if (!roleRecord) {
      return null;
    }

    return Roles.create({
      name: roleRecord.denominacion,
      description: '',
      permissions: [],
      hierarchy: roleRecord.jerarquia,
    });
  }

  async getRolesByMaxHierarchy({
    maxHierarchy,
  }: IGetRolesByMaxHierarchyRepository): Promise<Roles[]> {
    const roles = await RolesModel.findAll({
      where: {
        jerarquia: {
          [Op.lte]: maxHierarchy,
        },
      },
    });

    return roles.map((rol) =>
      Roles.create({
        name: rol.denominacion,
        description: '',
        permissions: [],
        hierarchy: rol.jerarquia,
      }),
    );
  }

  async getPermissions({
    requestContext,
  }: IGetPermissionsRepository): Promise<Permissions[]> {
    throw new Error('Method not implemented.');
  }

  async getPermissionsByUser({
    requestContext,
  }: IGetPermissionsByUserRepository): Promise<string[]> {
    const ownerId = this.requireOwnerId(requestContext);
    const userId = requestContext.values.userId;

    const user = await UserModel.findOne({
      where: { id: userId, id_propietario: ownerId },
      include: [
        {
          model: RolesModel,
          through: { attributes: [] },
          include: [
            {
              model: PermissionsModel,
              through: { attributes: [] },
            },
          ],
        },
      ],
    });

    if (!user) {
      throw new Error(`Usuario con ID ${userId} no encontrado`);
    }

    const roles = user?.RolesModels;

    const permissions = roles?.flatMap((rol) => rol.PermissionsModels) || null;

    if (!permissions) {
      throw new Error(`Permisos para Usuario con ID ${userId} no encontrado`);
    }

    return permissions.map((p) => p.codigo);
  }

  async associateUserToRole({
    userId,
    role,
    requestContext,
  }: IAssociateUserToRoleRepository): Promise<void> {
    await this.assertUserInTenant(userId, requestContext);

    // Buscar si ya existe una relación entre el usuario y un rol
    const existingRelation = await Users_RolesModel.findOne({
      where: { id_usuario: userId },
    });

    const existingRol = await RolesModel.findOne({
      where: { denominacion: role },
    });

    if (!existingRol) throw new Error('Rol no encontrado');

    const newRoleId = existingRol.id;

    if (existingRelation) {
      // Si ya tiene un rol asignado, actualizar el rol
      if (existingRelation.id_rol !== newRoleId) {
        await existingRelation.update({ id_rol: newRoleId });
      }
    } else {
      // Si no tiene un rol asignado, crear una nueva relación
      await Users_RolesModel.create({
        id_usuario: userId,
        id_rol: newRoleId,
      });
    }
  }

  async dissociateUserToRole({
    userId,
    requestContext,
  }: IDissociateUserToRoleRepository): Promise<void> {
    await this.assertUserInTenant(userId, requestContext);

    await Users_RolesModel.destroy({
      where: { id_usuario: userId },
    });
  }

  async getRoleByUser({
    userId,
    requestContext,
  }: IGetRoleByUserRepository): Promise<string | null> {
    if (!(await this.userBelongsToTenant(userId, requestContext))) {
      return null;
    }

    const foundRole = await Users_RolesModel.findOne({
      where: { id_usuario: userId },
    });

    if (!foundRole) return null;

    const roleName = await RolesModel.findOne({
      where: { id: foundRole.id_rol },
    });

    return roleName?.denominacion || null;
  }
}

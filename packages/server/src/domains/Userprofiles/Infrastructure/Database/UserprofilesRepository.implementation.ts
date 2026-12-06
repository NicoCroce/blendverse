import {
  IDeleteUserprofileRepository,
  ICreateUserprofileRepository,
  IUpdateUserprofileRepository,
  Userprofile,
  UserprofilesRepository,
} from '../../Domain';
import { IRequestContext } from '@server/Application';
import { TenantAwareRepository } from '@server/Infrastructure/Database/TenantAwareRepository';

import { UserprofileModel } from './Userprofile.model';
import { UserModel } from '@server/domains/Users/Infrastructure/Database/Users.model';
import { ProfileModel } from '@server/domains/Profiles';

export class UserprofilesRepositoryImplementation
  extends TenantAwareRepository
  implements UserprofilesRepository
{
  /**
   * `usuarios_perfiles` no tiene id_propietario: el aislamiento se resuelve
   * verificando que el usuario y el perfil referenciados pertenezcan al tenant.
   */
  private async belongsToTenant(
    ownerId: number,
    id_usuario?: number | null,
    id_perfil?: number | null,
  ): Promise<boolean> {
    if (id_usuario) {
      const user = await UserModel.findOne({
        where: { id: id_usuario, id_propietario: ownerId },
      });
      if (!user) return false;
    }
    if (id_perfil) {
      const profile = await ProfileModel.findOne({
        where: { id: id_perfil, id_propietario: ownerId },
      });
      if (!profile) return false;
    }
    return true;
  }

  private findOwnedUserprofile(id: number, ownerId: number) {
    return UserprofileModel.findOne({
      where: { id },
      include: [
        {
          model: UserModel,
          as: 'User',
          where: { id_propietario: ownerId },
          required: true,
          attributes: [],
        },
      ],
    });
  }

  async createUserprofile({
    userprofile,
    requestContext,
  }: ICreateUserprofileRepository): Promise<Userprofile | null> {
    const ownerId = this.requireOwnerId(requestContext);
    if (!userprofile) {
      return null;
    }
    const { id, id_usuario, id_perfil } = userprofile.values;
    if (!(await this.belongsToTenant(ownerId, id_usuario, id_perfil))) {
      return null;
    }
    const newUserprofile = await UserprofileModel.create({
      id: id ?? 0,
      id_usuario: id_usuario ?? 0,
      id_perfil: id_perfil ?? 0,
    });
    if (!newUserprofile) return null;
    return Userprofile.create({
      id: (newUserprofile.id as number) ?? 0,
      id_usuario: (newUserprofile.id_usuario as number) ?? 0,
      id_perfil: (newUserprofile.id_perfil as number) ?? 0,
    });
  }

  async updateUserprofile({
    userprofile,
    requestContext,
  }: IUpdateUserprofileRepository): Promise<number | null> {
    const ownerId = this.requireOwnerId(requestContext);
    const { id, id_usuario, id_perfil } = userprofile.values;
    if (!id) return null;

    const existing = await this.findOwnedUserprofile(id, ownerId);
    if (!existing) return null;

    if (!(await this.belongsToTenant(ownerId, id_usuario, id_perfil))) {
      return null;
    }

    await existing.update({ id_usuario, id_perfil });
    return id;
  }

  async deleteUserprofile({
    id,
    requestContext,
  }: IDeleteUserprofileRepository): Promise<number | null> {
    const ownerId = this.requireOwnerId(requestContext);
    const existing = await this.findOwnedUserprofile(id, ownerId);
    if (!existing) return null;

    await existing.destroy();
    return id;
  }

  async getAllProfilesByUser(
    params: IRequestContext,
  ): Promise<Userprofile[] | null> {
    const ownerId = this.requireOwnerId(params.requestContext);
    const userId = params.requestContext.values.userId;
    const userprofiles = await UserprofileModel.findAll({
      where: { id_usuario: userId },
      attributes: ['id', 'id_usuario', 'id_perfil'],
      include: [
        {
          model: UserModel,
          attributes: ['nombre'],
          as: 'User',
          where: { id_propietario: ownerId },
          required: true,
        },
        {
          model: ProfileModel,
          attributes: ['denominacion', 'prioridad_precio'],
          as: 'Profile',
        },
      ],
    });

    if (!userprofiles || userprofiles.length === 0) {
      return null;
    }

    return userprofiles.map((row: UserprofileModel) => {
      const { id, id_usuario, id_perfil } = row.dataValues;
      const user = row.get('User') as unknown as { nombre: string } | undefined;
      const profile = row.get('Profile') as unknown as
        | { denominacion: string; prioridad_precio: number }
        | undefined;
      return Userprofile.create({
        id: (id as number) ?? 0,
        id_usuario: (id_usuario as number) ?? 0,
        id_perfil: (id_perfil as number) ?? 0,
        userName: (user?.nombre || '')?.toString() ?? '',
        profileName: (profile?.denominacion || '')?.toString() ?? '',
        prioridad_precio: profile?.prioridad_precio ?? 0,
      });
    });
  }
}

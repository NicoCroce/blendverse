import { asClass } from 'awilix';
import { PermissionsController } from './Infrastructure/Controllers';
import { PermissionsRepositoryImplementation } from './Infrastructure/Database';
import {
  AssociateUserToRole,
  GetPermissions,
  GetPermissionsByUser,
  GetRoleByUser,
  GetRoles,
  PermissionsService,
} from './Application';
import { container } from '@server/Infrastructure/di/Container';

export const permissionsApp = {
  permissionsRepository: asClass(PermissionsRepositoryImplementation),
  permissionsService: asClass(PermissionsService),
  permissionsController: asClass(PermissionsController),
  _getPermissions: asClass(GetPermissions),
  _getRoles: asClass(GetRoles),
  _getPermissionsByUser: asClass(GetPermissionsByUser),
  _associateUserToRole: asClass(AssociateUserToRole),
  _getRoleByUser: asClass(GetRoleByUser),
};

export const permissionsController = () =>
  container.resolve<PermissionsController>('permissionsController');

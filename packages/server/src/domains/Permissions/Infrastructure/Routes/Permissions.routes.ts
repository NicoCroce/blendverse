import { permissionsController } from '../../permissions.di';

export const PermissionsRoutes = () => {
  const { getPermissions, getRoles, getPermissionByUser, getRoleByUser } =
    permissionsController();

  return {
    permissions: {
      getPermissions: getPermissions(),
      getRoles: getRoles(),
      getPermissionByUser: getPermissionByUser(),
      getRoleByUser: getRoleByUser(),
    },
  };
};

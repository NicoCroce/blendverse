import { usersController } from '../../users.di';

export const UserRoutes = () => {
  const {
    getUsers,
    getUser,
    registerUser,
    deleteUser,
    updateUser,
    changePassword,
    getSelectUser,
  } = usersController();

  return {
    users: {
      getAll: getUsers(),
      create: registerUser(),
      get: getUser(),
      delete: deleteUser(),
      update: updateUser(),
      changePassword: changePassword(),
      getSelect: getSelectUser(),
    },
  };
};

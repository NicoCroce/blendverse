import { asClass } from 'awilix';
import { UsersService } from './Application';
import { UsersController } from './Infrastructure/Controllers';
import { UsersRepositoryImplementation } from './Infrastructure/Database';
import {
  GetUsers,
  GetUser,
  RegisterUser,
  SendNewUserEmail,
  DeleteUser,
  UpdateUser,
  ChangePassword,
  GetSelectUser,
  GetEmailsByUsersId,
  ValidateUserPassword,
  RenewPassword,
} from './Application';
import { container } from '@server/Infrastructure/di/Container';

export const userApp = {
  usersRepository: asClass(UsersRepositoryImplementation),
  usersService: asClass(UsersService),
  usersController: asClass(UsersController),
  _getUsers: asClass(GetUsers),
  _getUser: asClass(GetUser),
  _registerUser: asClass(RegisterUser),
  _sendNewUserEmail: asClass(SendNewUserEmail),
  _deleteUser: asClass(DeleteUser),
  _updateUser: asClass(UpdateUser),
  _changePassword: asClass(ChangePassword),
  _getSelectUser: asClass(GetSelectUser),
  _getEmailsByUsersId: asClass(GetEmailsByUsersId),
  _renewPassword: asClass(RenewPassword),
  _validateUserPassword: asClass(ValidateUserPassword),
};

export const usersController = () =>
  container.resolve<UsersController>('usersController');

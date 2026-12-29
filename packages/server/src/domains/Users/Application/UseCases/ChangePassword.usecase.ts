import { AppError, executeUseCase, IUseCase } from '@server/Application';
import { ValidateUserPassword } from './ValidateUserPassword.usecase';
import { IChangePassword } from '../users.types';
import { UserRepository } from '../../Domain/User.repository';
import { UserPassword } from '../../Domain/ValueObjects/UserPassword.value';
import { getCryptedPassword } from '@server/Infrastructure/utils/bcrypt';

export class ChangePassword implements IUseCase<void> {
  constructor(
    private readonly usersRepository: UserRepository,
    private readonly _validateUserPassword: ValidateUserPassword,
  ) {}

  async execute({
    input: { password, newPassword, rePassword },
    requestContext,
  }: IChangePassword): Promise<void> {
    if (newPassword !== rePassword) {
      throw new AppError('Las contraseñas nuevas no coinciden');
    }
    const { value: validPassword } = new UserPassword(newPassword);

    const user = await executeUseCase({
      useCase: this._validateUserPassword,
      input: { id: requestContext.values.userId, password },
      requestContext,
    });

    if (!user) throw new AppError('No se puede validar el usuario');

    // El repositorio devuelve null si no actualizó ninguna fila.
    const result = await this.usersRepository
      .changePassword({
        password: getCryptedPassword(validPassword),
        requestContext,
      })
      .catch(() => null);

    if (result === null) {
      throw new AppError('No se pudo cambiar la constraseña');
    }
  }
}

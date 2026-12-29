import { AppError, IUseCase } from '@server/Application';
import { UserRepository } from '../../Domain';
import { IRenewPassword } from '../users.types';
import { UserPassword } from '../../Domain/ValueObjects/UserPassword.value';
import { getCryptedPassword } from '@server/Infrastructure/utils/bcrypt';

export class RenewPassword implements IUseCase<void> {
  constructor(private readonly usersRepository: UserRepository) {}

  async execute({
    input: { mail, newPassword, rePassword },
    requestContext,
  }: IRenewPassword): Promise<void> {
    if (newPassword !== rePassword) {
      throw new AppError('Las contraseñas nuevas no coinciden');
    }
    const { value: validPassword } = new UserPassword(newPassword);

    try {
      await this.usersRepository.renewPassword({
        mail,
        password: getCryptedPassword(validPassword),
        requestContext,
      });
    } catch (error) {
      throw new AppError(`No se pudo cambiar la constraseña:  ${error}}`);
    }
  }
}

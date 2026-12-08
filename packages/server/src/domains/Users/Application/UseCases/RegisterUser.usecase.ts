import { AppError, executeUseCase, IUseCase } from '@server/Application';
import { getCryptedPassword } from '@server/Infrastructure/utils/bcrypt';
import { UserRepository } from '../../Domain/User.repository';
import { User } from '../../Domain/User.entity';
import { IRegisterUser } from '../users.types';
import { AssociateUserToRole } from '@server/domains/Permissions';
import { AssociateUserToProfile } from '@server/domains/Userprofiles';
import { SendNewUserEmail } from './SendNewUserEmail.usecase';

export class RegisterUser implements IUseCase<User> {
  constructor(
    private readonly usersRepository: UserRepository,
    private readonly _associateUserToRole: AssociateUserToRole,
    private readonly _associateUserToProfile: AssociateUserToProfile,
    private readonly _sendNewUserEmail: SendNewUserEmail,
  ) {}

  async execute({
    input: { mail, name, password, rePassword, role, profile },
    requestContext,
  }: IRegisterUser): Promise<User> {
    if (password !== rePassword) {
      throw new AppError('Las contraseñas son diferentes');
    }

    const existing = await this.usersRepository.validateUser({
      mail,
      requestContext,
    });
    if (existing) throw new AppError('El usuario ya existe', 409);

    password = getCryptedPassword(password);

    const ownerId = requestContext.values.ownerId;

    const user = User.create({
      ownerId,
      mail,
      name,
      password,
      renewPassword: true,
    });

    const createdUser = await this.usersRepository.registerUser({
      user,
      requestContext,
    });

    const userId = createdUser.values.id;

    if (!userId) throw new AppError('Error al crear el usuario', 500);

    // Asociar rol si se proporcionó
    if (role) {
      try {
        await executeUseCase({
          requestContext,
          useCase: this._associateUserToRole,
          input: { role, userId },
        });
      } catch {
        throw new AppError('No se pudo asignar el rol');
      }
    }

    // Asociar perfil si se proporcionó
    if (profile) {
      try {
        await executeUseCase({
          requestContext,
          useCase: this._associateUserToProfile,
          input: { profileId: parseInt(profile), userId },
        });
      } catch {
        throw new AppError('No se pudo asignar el perfil');
      }
    }

    await executeUseCase({
      requestContext,
      useCase: this._sendNewUserEmail,
      input: { name, mail },
    });

    return createdUser;
  }
}

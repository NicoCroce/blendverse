import { AppError } from '@server/Application';
import { PASSWORD_MIN_LENGTH } from '../Users.constants';

export class UserPassword {
  constructor(readonly value: string) {
    this.validatePassword();
  }

  private validatePassword() {
    if (this.value.length < PASSWORD_MIN_LENGTH) {
      throw new AppError(
        `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`,
        400,
        'BAD_REQUEST',
      );
    }
  }
}

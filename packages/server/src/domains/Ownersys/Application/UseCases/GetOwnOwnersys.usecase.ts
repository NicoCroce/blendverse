import { AppError, IUseCase } from '@server/Application';
import { Ownersys } from '../../Domain';
import { IGetOwnersys } from '../ownersys.types';
import { GetOwnersys } from './GetOwnersys.usecase';

/**
 * Datos de la empresa de la sesión. Los de otra empresa responden 404 para no
 * confirmar que existe. `GetOwnersys` queda para el uso interno (login).
 */
export class GetOwnOwnersys implements IUseCase<Ownersys | null> {
  constructor(private readonly _getOwnersys: GetOwnersys) {}

  async execute({
    input,
    requestContext,
  }: IGetOwnersys): Promise<Ownersys | null> {
    if (input !== requestContext.values.ownerId) {
      throw new AppError('Registro no encontrado', 404, 'NOT_FOUND');
    }

    return this._getOwnersys.execute({ input, requestContext });
  }
}

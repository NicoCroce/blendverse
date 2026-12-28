import { executeUseCase } from '@server/Application';
import { Ownersys } from '../Domain';
import { IUpdateTheme, IGetOwnerTheme, IGetOwnersys } from './ownersys.types';
import { ChangeTheme, GetOwnerTheme, GetOwnOwnersys } from './UseCases';

export class OwnersysService {
  constructor(
    private readonly _changeTheme: ChangeTheme,
    private readonly _getOwnerTheme: GetOwnerTheme,
    private readonly _getOwnOwnersys: GetOwnOwnersys,
  ) {}
  async getOwnersys({
    input,
    requestContext,
  }: IGetOwnersys): Promise<Ownersys | null> {
    return executeUseCase({
      useCase: this._getOwnOwnersys,
      input,
      requestContext,
    });
  }
  async updateTheme({
    input,
    requestContext,
  }: IUpdateTheme): Promise<number | null> {
    return executeUseCase({
      useCase: this._changeTheme,
      input,
      requestContext,
    });
  }

  async getOwnerTheme({ requestContext }: IGetOwnerTheme) {
    return executeUseCase({
      useCase: this._getOwnerTheme,
      requestContext,
    });
  }
}

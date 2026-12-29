import { asClass } from 'awilix';
import {
  OwnersysService,
  ChangeTheme,
  GetOwnerTheme,
  GetOwnersys,
  GetOwnOwnersys,
} from './Application';
import { OwnersysController } from './Infrastructure/Controllers';
import { OwnersysRepositoryImplementation } from './Infrastructure/Database';
import { container } from '@server/Infrastructure/di/Container';

export const ownersysApp = {
  ownersysRepository: asClass(OwnersysRepositoryImplementation),
  ownersysService: asClass(OwnersysService),
  ownersysController: asClass(OwnersysController),
  _getOwnersys: asClass(GetOwnersys),
  _getOwnOwnersys: asClass(GetOwnOwnersys),
  _changeTheme: asClass(ChangeTheme),
  _getOwnerTheme: asClass(GetOwnerTheme),
};

export const ownersysController = () =>
  container.resolve<OwnersysController>('ownersysController');

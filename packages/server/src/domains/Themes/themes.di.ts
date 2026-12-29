import { asClass } from 'awilix';
import { ThemesService, GetAllThemes, GetTheme } from './Application';
import { ThemesController } from './Infrastructure/Controllers';
import { ThemesRepositoryImplementation } from './Infrastructure/Database';
import { container } from '@server/Infrastructure/di/Container';

export const themeApp = {
  themesRepository: asClass(ThemesRepositoryImplementation),
  themesService: asClass(ThemesService),
  themesController: asClass(ThemesController),
  _getAllThemes: asClass(GetAllThemes),
  _getTheme: asClass(GetTheme),
};

export const themesController = () =>
  container.resolve<ThemesController>('themesController');

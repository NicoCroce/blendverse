import { themesController } from '../../themes.di';

export const ThemeRoutes = () => {
  const { getAllThemes, getTheme } = themesController();

  return {
    themes: {
      getAll: getAllThemes(),
      get: getTheme(),
    },
  };
};

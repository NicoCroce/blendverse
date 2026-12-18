import { isLogged } from '@app/Application/Helpers/session';
import { ThemesService } from '../Config.service';

export const useGetThemes = () => {
  return ThemesService.getAll.useQuery(undefined, {
    enabled: isLogged(),
  });
};

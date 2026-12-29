import { isLogged } from '@app/Application/Helpers/session';
import { ThemesService } from '@app/Domains/Config/Config.service';

export const useGetTheme = (id: number) => {
  return ThemesService.get.useQuery(id, {
    enabled: isLogged() && id !== undefined,
  });
};

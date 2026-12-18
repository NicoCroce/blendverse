import { isLogged } from '@app/Application/Helpers/session';
import { OwnserSysService } from '../Config.service';

export const useGetOwnerTheme = () => {
  const { data, ...res } = OwnserSysService.getOwnerTheme.useQuery(undefined, {
    enabled: isLogged(),
  });

  return { dataOwnerTheme: data, res };
};

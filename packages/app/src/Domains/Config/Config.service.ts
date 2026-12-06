import { createTRPCReact } from '@trpc/react-query';
import { TOwnersysRouter } from '@server/domains/Ownersys';
import { TThemeRouter } from '@server/domains/Themes';

export const _ownserSysService = createTRPCReact<TOwnersysRouter>();
export const OwnserSysService = _ownserSysService.ownersys;

export const _themesService = createTRPCReact<TThemeRouter>();
export const ThemesService = _themesService.themes;

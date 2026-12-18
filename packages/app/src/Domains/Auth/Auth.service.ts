import { createTRPCReact } from '@trpc/react-query';
import { TAuthRouter } from '@server/domains/Auth';
import { TPermissionsRouter } from '@server/domains/Permissions';
import { trpcClientApi } from '@app/Infrastructure/Services/clientApi';

export const _authService = createTRPCReact<TAuthRouter>();
export const AuthService = _authService.auth;

export const _permissionsService = createTRPCReact<TPermissionsRouter>();
export const PermissionsService = _permissionsService.permissions;

/** Llamadas sueltas, fuera de React Query: no se guardan ni se reintentan. */
export const requestLogout = () => trpcClientApi.auth.logout.mutate();
/** Cualquier procedure protegido sirve para saber si el server acepta la sesión. */
export const requestSessionCheck = () =>
  trpcClientApi.permissions.getPermissionByUser.query();

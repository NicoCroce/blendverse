import { router } from '@server/Infrastructure/trpc';
import { UserRoutes } from './Users.routes';

const _UserRouter = () => router(UserRoutes());
export type TUserRouter = ReturnType<typeof _UserRouter>;

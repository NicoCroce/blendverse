import { Express } from 'express';
import { UserRoutes } from '@server/domains/Users';
import { router, trpcExpress, createContext } from '../trpc';
import { AuthRoutes } from '@server/domains/Auth';
import { PermissionsRoutes } from '@server/domains/Permissions';
import { OwnersysRoutes } from '@server/domains/Ownersys';
import { ThemeRoutes } from '@server/domains/Themes';
import { FeaturesRoutes } from '@server/domains/Features';
// @gen:imports (no borrar: lo usa pnpm gen)

const MainRouter = () => {
  const AllRouters = {
    ...OwnersysRoutes(),
    ...UserRoutes(),
    ...AuthRoutes(),
    ...PermissionsRoutes(),
    ...ThemeRoutes(),
    ...FeaturesRoutes(),
    // @gen:routes (no borrar: lo usa pnpm gen)
  };
  return router(AllRouters);
};

const InstanceMainRouter = (app: Express) => {
  app.use(
    '/api',
    trpcExpress.createExpressMiddleware({
      router: MainRouter(),
      createContext,
    }),
  );
};

export type TMainRouter = ReturnType<typeof MainRouter>;
export { InstanceMainRouter };

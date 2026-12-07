import { router } from '@server/Infrastructure/trpc';
import { FeaturesRoutes } from './Features.routes';

const _FeaturesRouter = () => router(FeaturesRoutes());
export type TFeaturesRouter = ReturnType<typeof _FeaturesRouter>;

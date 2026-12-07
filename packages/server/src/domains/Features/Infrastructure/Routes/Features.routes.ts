import { featuresController } from '../../features.di';

export const FeaturesRoutes = () => {
  const { getFeatureEmployees, setFeatureEmployees, isFeatureEnabled } =
    featuresController();

  return {
    features: {
      getEmployees: getFeatureEmployees(),
      setEmployees: setFeatureEmployees(),
      isEnabled: isFeatureEnabled(),
    },
  };
};

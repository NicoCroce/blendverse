import { asClass } from 'awilix';
import { container } from '@server/Infrastructure/di/Container';
import {
  FeaturesService,
  GetFeatureEmployees,
  GetManageableCompanyFeatureId,
  IsCompanyFeatureEnabled,
  IsFeatureEnabled,
  IsUserFeatureEnabled,
  SetFeatureEmployees,
} from './Application';
import { FeaturesController } from './Infrastructure/Controllers';
import { FeaturesRepositoryImplementation } from './Infrastructure/Database';

export const featuresApp = {
  featuresRepository: asClass(FeaturesRepositoryImplementation),
  featuresService: asClass(FeaturesService),
  featuresController: asClass(FeaturesController),
  _isCompanyFeatureEnabled: asClass(IsCompanyFeatureEnabled),
  _isUserFeatureEnabled: asClass(IsUserFeatureEnabled),
  _isFeatureEnabled: asClass(IsFeatureEnabled),
  _getManageableCompanyFeatureId: asClass(GetManageableCompanyFeatureId),
  _getFeatureEmployees: asClass(GetFeatureEmployees),
  _setFeatureEmployees: asClass(SetFeatureEmployees),
};

export const featuresController = () =>
  container.resolve<FeaturesController>('featuresController');

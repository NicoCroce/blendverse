import { protectedProcedure } from '@server/Infrastructure';
import { executeService } from '@server/Application';
import { FeaturesService } from '../../Application';
import {
  GetFeatureEmployeesInputSchema,
  IsFeatureEnabledInputSchema,
  SetFeatureEmployeesInputSchema,
} from '../../Application/features.types';

export class FeaturesController {
  constructor(private readonly featuresService: FeaturesService) {}

  getFeatureEmployees = () =>
    protectedProcedure
      .input(GetFeatureEmployeesInputSchema)
      .query(
        executeService(
          this.featuresService.getFeatureEmployees.bind(this.featuresService),
        ),
      );

  setFeatureEmployees = () =>
    protectedProcedure
      .input(SetFeatureEmployeesInputSchema)
      .mutation(
        executeService(
          this.featuresService.setFeatureEmployees.bind(this.featuresService),
        ),
      );

  isFeatureEnabled = () =>
    protectedProcedure
      .input(IsFeatureEnabledInputSchema)
      .query(
        executeService(
          this.featuresService.isFeatureEnabled.bind(this.featuresService),
        ),
      );
}

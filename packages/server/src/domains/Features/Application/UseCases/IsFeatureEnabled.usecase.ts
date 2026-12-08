import { IUseCase } from '@server/Application';
import {
  IIsFeatureEnabled,
  IIsFeatureEnabledResponse,
} from '../features.types';
import { IsCompanyFeatureEnabled } from './IsCompanyFeatureEnabled.usecase';
import { IsUserFeatureEnabled } from './IsUserFeatureEnabled.usecase';

/** Estado de una funcionalidad para la empresa y el usuario del contexto. */
export class IsFeatureEnabled implements IUseCase<IIsFeatureEnabledResponse> {
  constructor(
    private readonly _isCompanyFeatureEnabled: IsCompanyFeatureEnabled,
    private readonly _isUserFeatureEnabled: IsUserFeatureEnabled,
  ) {}

  async execute({
    input: { feature },
    requestContext,
  }: IIsFeatureEnabled): Promise<IIsFeatureEnabledResponse> {
    const [company, user] = await Promise.all([
      this._isCompanyFeatureEnabled.execute({
        input: { feature },
        requestContext,
      }),
      this._isUserFeatureEnabled.execute({
        input: { feature, userId: requestContext.values.userId },
        requestContext,
      }),
    ]);

    return { company, user };
  }
}

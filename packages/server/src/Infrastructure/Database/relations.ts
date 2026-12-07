import { relatePermissions } from '@server/domains/Permissions/Infrastructure/Database/Relations';
import { relateUsers } from '@server/domains/Users/Infrastructure/Database/Relations';
import { relateUserprofiles } from '@server/domains/Userprofiles/Infrastructure/Database/Relations';
import { relateFeatures } from '@server/domains/Features/Infrastructure/Database/Relations';

export const relateModels = () => {
  relateUsers();
  relatePermissions();
  relateUserprofiles();
  relateFeatures();
};

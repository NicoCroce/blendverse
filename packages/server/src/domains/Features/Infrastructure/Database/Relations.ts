import { UserModel } from '@server/domains/Users/Infrastructure/Database/Users.model';
import { CompanyFeaturesModel } from './CompanyFeatures.model';
import { FeaturesModel } from './Features.model';
import { UserFeaturesModel } from './UserFeatures.model';

export const relateFeatures = () => {
  // Funcionalidades → Propietarios_funcionalidades
  FeaturesModel.hasMany(CompanyFeaturesModel, {
    foreignKey: 'id_funcionalidad',
  });
  CompanyFeaturesModel.belongsTo(FeaturesModel, {
    foreignKey: 'id_funcionalidad',
    as: 'Feature',
  });

  // Propietarios_funcionalidades → Usuarios_funcionalidades
  CompanyFeaturesModel.hasMany(UserFeaturesModel, {
    foreignKey: 'id_propietario_funcionalidad',
  });
  UserFeaturesModel.belongsTo(CompanyFeaturesModel, {
    foreignKey: 'id_propietario_funcionalidad',
  });

  // User → Usuarios_funcionalidades
  UserModel.hasMany(UserFeaturesModel, {
    foreignKey: 'id_usuario',
    as: 'UserFeatures',
  });
  UserFeaturesModel.belongsTo(UserModel, { foreignKey: 'id_usuario' });
};

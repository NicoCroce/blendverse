import { sequelize } from '@server/Infrastructure/Database';
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
} from 'sequelize';
import { PermissionsModel } from './Permissions.model';

export class UsersRolesModel extends Model<
  InferAttributes<UsersRolesModel>,
  InferCreationAttributes<UsersRolesModel>
> {
  declare id: CreationOptional<number>;
  declare id_usuario: number;
  declare id_rol: number;

  declare readonly PermissionsModels: NonAttribute<
    InferAttributes<PermissionsModel>
  >;
}

UsersRolesModel.init(
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    id_usuario: DataTypes.NUMBER,
    id_rol: DataTypes.NUMBER,
  },
  {
    sequelize,
    paranoid: true,
    timestamps: true,
    tableName: 'usuarios_roles',
  },
);

import { sequelize } from '@server/Infrastructure/Database';
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';

export class UserFeaturesModel extends Model<
  InferAttributes<UserFeaturesModel>,
  InferCreationAttributes<UserFeaturesModel>
> {
  declare id: CreationOptional<number>;
  declare id_usuario: number;
  declare id_propietario_funcionalidad: number;
  declare habilitado: boolean;

  declare createdAt: CreationOptional<Date>;
  declare updatedAt?: CreationOptional<Date>;
  declare deletedAt?: CreationOptional<Date | null>;
}

UserFeaturesModel.init(
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    id_usuario: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    id_propietario_funcionalidad: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    habilitado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
    deletedAt: DataTypes.DATE,
  },
  {
    sequelize,
    paranoid: true,
    timestamps: true,
    tableName: 'Usuarios_funcionalidades',
  },
);

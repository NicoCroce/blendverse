import { sequelize } from '@server/Infrastructure/Database';
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';

export class CompanyFeaturesModel extends Model<
  InferAttributes<CompanyFeaturesModel>,
  InferCreationAttributes<CompanyFeaturesModel>
> {
  declare id: CreationOptional<number>;
  declare id_propietario: number;
  declare id_funcionalidad: number;

  declare createdAt: CreationOptional<Date>;
  declare updatedAt?: CreationOptional<Date>;
  declare deletedAt?: CreationOptional<Date | null>;
}

CompanyFeaturesModel.init(
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    id_propietario: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    id_funcionalidad: {
      type: DataTypes.BIGINT,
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
    tableName: 'Propietarios_funcionalidades',
  },
);

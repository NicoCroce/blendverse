import { IFeatureEmployee } from './Features.types';

export class FeatureEmployee {
  constructor(
    private readonly _id: number,
    private readonly _nombre: string,
    private readonly _apellido: string,
    private readonly _email: string,
    private readonly _enabled: boolean,
  ) {}

  static create({
    id,
    nombre,
    apellido,
    email,
    enabled,
  }: IFeatureEmployee): FeatureEmployee {
    return new FeatureEmployee(id, nombre, apellido, email, enabled);
  }

  toJSON() {
    return this.values;
  }

  get values(): IFeatureEmployee {
    return {
      id: this._id,
      nombre: this._nombre,
      apellido: this._apellido,
      email: this._email,
      enabled: this._enabled,
    };
  }
}

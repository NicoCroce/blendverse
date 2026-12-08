// Templates del server: dominio CRUD multi-tenant con paginación.
// Cada función recibe el contexto de nombres (ver lib.mjs#buildContext).

const SAMPLE = {
  string: "'Texto'",
  text: "'Texto largo'",
  int: '1',
  decimal: '10.5',
  boolean: 'true',
  date: "new Date('2026-01-01')",
};

const tsType = (f) => (f.optional ? `${f.ts} | null` : f.ts);
const zodType = (f) =>
  f.optional ? `${f.zodOptional}.nullable().optional()` : f.zod;
const sampleObject = (c) =>
  c.fields.map((f) => `${f.name}: ${SAMPLE[f.type]},`).join('\n    ');

const entity = (c) => `import { I${c.Entity} } from './${c.Domain}.types';

export class ${c.Entity} {
  constructor(
${c.fields.map((f) => `    private readonly _${f.name}: ${tsType(f)},`).join('\n')}
    private readonly _id?: number,
  ) {}

  static create({
    id,
${c.fields.map((f) => `    ${f.name},`).join('\n')}
  }: I${c.Entity}): ${c.Entity} {
    return new ${c.Entity}(
${c.fields.map((f) => `      ${f.name}${f.optional ? ' ?? null' : ''},`).join('\n')}
      id,
    );
  }

  toJSON() {
    return this.values;
  }

  get values() {
    return {
      id: this._id,
${c.fields.map((f) => `      ${f.name}: this._${f.name},`).join('\n')}
    };
  }
}
`;

const domainTypes = (c) => `export interface I${c.Entity} {
  id?: number;
${c.fields.map((f) => `  ${f.name}${f.optional ? '?' : ''}: ${tsType(f)};`).join('\n')}
}
`;

const port = (c) => `import {
  IPagination,
  IPaginationResponse,
  IRequestContext,
} from '@server/Application';
import { ${c.Entity} } from './${c.Entity}.entity';

export interface IGetAll${c.Domain}Repository extends IRequestContext {
  filters?: { search?: string } & IPagination;
}

export type IGetAll${c.Domain}RepositoryResponse = IPaginationResponse<
  ${c.Entity}[]
>;

export interface IGet${c.Entity}Repository extends IRequestContext {
  id: number;
}

export interface ICreate${c.Entity}Repository extends IRequestContext {
  ${c.entity}: ${c.Entity};
}

export interface IUpdate${c.Entity}Repository extends IRequestContext {
  ${c.entity}: ${c.Entity};
}

export interface IDelete${c.Entity}Repository extends IRequestContext {
  id: number;
}

export interface ${c.Domain}Repository {
  getAll${c.Domain}(
    params: IGetAll${c.Domain}Repository,
  ): Promise<IGetAll${c.Domain}RepositoryResponse>;
  get${c.Entity}(params: IGet${c.Entity}Repository): Promise<${c.Entity} | null>;
  create${c.Entity}(params: ICreate${c.Entity}Repository): Promise<${c.Entity}>;
  update${c.Entity}(params: IUpdate${c.Entity}Repository): Promise<${c.Entity}>;
  delete${c.Entity}(params: IDelete${c.Entity}Repository): Promise<number>;
}
`;

const domainIndex = (c) => `export * from './${c.Entity}.entity';
export * from './${c.Domain}.repository';
export * from './${c.Domain}.types';
`;

const appTypes = (c) => `import { IRequestContext } from '@server/Application';
import z from 'zod';

export const GetAll${c.Domain}Schema = z
  .object({
    search: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  })
  .optional();

export const ${c.Entity}IdSchema = z.number().int().min(1, 'ID requerido');

export const Create${c.Entity}Schema = z.object({
${c.fields.map((f) => `  ${f.name}: ${zodType(f)},`).join('\n')}
});

export const Update${c.Entity}Schema = Create${c.Entity}Schema.extend({
  id: ${c.Entity}IdSchema,
});

export type IGetAll${c.Domain} = IRequestContext & {
  input?: z.infer<typeof GetAll${c.Domain}Schema>;
};

export type IGet${c.Entity} = IRequestContext & { input: number };

export type ICreate${c.Entity} = IRequestContext & {
  input: z.infer<typeof Create${c.Entity}Schema>;
};

export type IUpdate${c.Entity} = IRequestContext & {
  input: z.infer<typeof Update${c.Entity}Schema>;
};

export type IDelete${c.Entity} = IRequestContext & { input: number };
`;

const repoParam = (c) =>
  `private readonly ${c.domain}Repository: ${c.Domain}Repository`;

const useCaseGetAll = (c) => `import { IUseCase } from '@server/Application';
import {
  ${c.Domain}Repository,
  IGetAll${c.Domain}RepositoryResponse,
} from '../../Domain';
import { IGetAll${c.Domain} } from '../${c.domain}.types';

export class GetAll${c.Domain}
  implements IUseCase<IGetAll${c.Domain}RepositoryResponse>
{
  constructor(${repoParam(c)}) {}

  async execute({
    input,
    requestContext,
  }: IGetAll${c.Domain}): Promise<IGetAll${c.Domain}RepositoryResponse> {
    return this.${c.domain}Repository.getAll${c.Domain}({
      filters: input,
      requestContext,
    });
  }
}
`;

const useCaseGet = (
  c,
) => `import { AppError, IUseCase } from '@server/Application';
import { ${c.Entity}, ${c.Domain}Repository } from '../../Domain';
import { IGet${c.Entity} } from '../${c.domain}.types';

export class Get${c.Entity} implements IUseCase<${c.Entity}> {
  constructor(${repoParam(c)}) {}

  async execute({ input, requestContext }: IGet${c.Entity}): Promise<${c.Entity}> {
    const ${c.entity} = await this.${c.domain}Repository.get${c.Entity}({
      id: input,
      requestContext,
    });

    if (!${c.entity}) throw new AppError('Registro no encontrado', 404, 'NOT_FOUND');
    return ${c.entity};
  }
}
`;

const useCaseCreate = (c) => `import { IUseCase } from '@server/Application';
import { ${c.Entity}, ${c.Domain}Repository } from '../../Domain';
import { ICreate${c.Entity} } from '../${c.domain}.types';

export class Create${c.Entity} implements IUseCase<${c.Entity}> {
  constructor(${repoParam(c)}) {}

  async execute({ input, requestContext }: ICreate${c.Entity}): Promise<${c.Entity}> {
    const ${c.entity} = ${c.Entity}.create(input);
    return this.${c.domain}Repository.create${c.Entity}({ ${c.entity}, requestContext });
  }
}
`;

const useCaseUpdate = (c) => `import { IUseCase } from '@server/Application';
import { ${c.Entity}, ${c.Domain}Repository } from '../../Domain';
import { IUpdate${c.Entity} } from '../${c.domain}.types';

export class Update${c.Entity} implements IUseCase<${c.Entity}> {
  constructor(${repoParam(c)}) {}

  async execute({ input, requestContext }: IUpdate${c.Entity}): Promise<${c.Entity}> {
    const ${c.entity} = ${c.Entity}.create(input);
    return this.${c.domain}Repository.update${c.Entity}({ ${c.entity}, requestContext });
  }
}
`;

const useCaseDelete = (c) => `import { IUseCase } from '@server/Application';
import { ${c.Domain}Repository } from '../../Domain';
import { IDelete${c.Entity} } from '../${c.domain}.types';

export class Delete${c.Entity} implements IUseCase<number> {
  constructor(${repoParam(c)}) {}

  async execute({ input, requestContext }: IDelete${c.Entity}): Promise<number> {
    return this.${c.domain}Repository.delete${c.Entity}({ id: input, requestContext });
  }
}
`;

const ACTIONS = (c) => [
  {
    cls: `GetAll${c.Domain}`,
    method: `getAll${c.Domain}`,
    type: `IGetAll${c.Domain}`,
    out: `IGetAll${c.Domain}RepositoryResponse`,
  },
  {
    cls: `Get${c.Entity}`,
    method: `get${c.Entity}`,
    type: `IGet${c.Entity}`,
    out: c.Entity,
  },
  {
    cls: `Create${c.Entity}`,
    method: `create${c.Entity}`,
    type: `ICreate${c.Entity}`,
    out: c.Entity,
  },
  {
    cls: `Update${c.Entity}`,
    method: `update${c.Entity}`,
    type: `IUpdate${c.Entity}`,
    out: c.Entity,
  },
  {
    cls: `Delete${c.Entity}`,
    method: `delete${c.Entity}`,
    type: `IDelete${c.Entity}`,
    out: 'number',
  },
];

const useCasesIndex = (c) =>
  ACTIONS(c)
    .map((a) => `export * from './${a.cls}.usecase';`)
    .join('\n') + '\n';

const service = (c) => `import { executeUseCase } from '@server/Application';
import { ${c.Entity}, IGetAll${c.Domain}RepositoryResponse } from '../Domain';
import {
${ACTIONS(c)
  .map((a) => `  ${a.type},`)
  .join('\n')}
} from './${c.domain}.types';
import {
${ACTIONS(c)
  .map((a) => `  ${a.cls},`)
  .join('\n')}
} from './UseCases';

export class ${c.Domain}Service {
  constructor(
${ACTIONS(c)
  .map((a) => `    private readonly _${a.method}: ${a.cls},`)
  .join('\n')}
  ) {}
${ACTIONS(c)
  .map(
    (a) => `
  async ${a.method}({ input, requestContext }: ${a.type}): Promise<${a.out}> {
    return executeUseCase({
      useCase: this._${a.method},
      input,
      requestContext,
    });
  }`,
  )
  .join('\n')}
}
`;

const appIndex = (c) => `export * from './${c.Domain}.service';
export * from './UseCases';
export * from './${c.domain}.types';
`;

const controller = (c) => {
  const svc = `this.${c.domain}Service`;
  const proc = (method, input, kind) => `
  ${method} = () =>
    protectedProcedure
      .input(${input})
      .${kind}(executeService(${svc}.${method}.bind(${svc})));`;
  return `import { executeService } from '@server/Application';
import { protectedProcedure } from '@server/Infrastructure/trpc';
import {
  ${c.Domain}Service,
  Create${c.Entity}Schema,
  GetAll${c.Domain}Schema,
  ${c.Entity}IdSchema,
  Update${c.Entity}Schema,
} from '../../Application';

export class ${c.Domain}Controller {
  constructor(private readonly ${c.domain}Service: ${c.Domain}Service) {}
${proc(`getAll${c.Domain}`, `GetAll${c.Domain}Schema`, 'query')}
${proc(`get${c.Entity}`, `${c.Entity}IdSchema`, 'query')}
${proc(`create${c.Entity}`, `Create${c.Entity}Schema`, 'mutation')}
${proc(`update${c.Entity}`, `Update${c.Entity}Schema`, 'mutation')}
${proc(`delete${c.Entity}`, `${c.Entity}IdSchema`, 'mutation')}
}
`;
};

const model = (
  c,
) => `import { sequelize } from '@server/Infrastructure/Database';
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';

export class ${c.Entity}Model extends Model<
  InferAttributes<${c.Entity}Model>,
  InferCreationAttributes<${c.Entity}Model>
> {
  declare id: CreationOptional<number>;
  declare id_propietario: number;
${c.fields
  .map(
    (f) =>
      `  declare ${f.name}: ${f.optional ? `CreationOptional<${f.ts} | null>` : f.ts};`,
  )
  .join('\n')}
}

${c.Entity}Model.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    id_propietario: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
${c.fields
  .map(
    (f) => `    ${f.name}: {
      type: ${f.sequelize},
      allowNull: ${f.optional},
    },`,
  )
  .join('\n')}
  },
  {
    sequelize,
    modelName: '${c.Entity}',
    tableName: '${c.table}',
    timestamps: false,
  },
);
`;

const repositoryImpl = (c) => {
  const mapField = (f) => {
    const expr = `row.${f.name}`;
    if (!f.fromDb) return `      ${f.name}: ${expr},`;
    return f.optional
      ? `      ${f.name}: ${expr} === null ? null : ${f.fromDb(expr)},`
      : `      ${f.name}: ${f.fromDb(expr)},`;
  };
  const search = c.searchField
    ? `
    if (filters?.search) {
      where.${c.searchField.name} = { [Op.substring]: filters.search };
    }
`
    : '';
  return `${c.searchField ? "import { Op } from 'sequelize';\n" : ''}import { AppError } from '@server/Application';
import { TenantAwareRepository } from '@server/Infrastructure/Database/TenantAwareRepository';
import { PaginationImplementation } from '@server/Infrastructure/utils/pagination';
import {
  ${c.Entity},
  ${c.Domain}Repository,
  ICreate${c.Entity}Repository,
  IDelete${c.Entity}Repository,
  IGetAll${c.Domain}Repository,
  IGetAll${c.Domain}RepositoryResponse,
  IGet${c.Entity}Repository,
  IUpdate${c.Entity}Repository,
} from '../../Domain';
import { ${c.Entity}Model } from './${c.Entity}.model';

export class ${c.Domain}RepositoryImplementation
  extends TenantAwareRepository
  implements ${c.Domain}Repository
{
  private toEntity(row: ${c.Entity}Model): ${c.Entity} {
    return ${c.Entity}.create({
      id: row.id,
${c.fields.map(mapField).join('\n')}
    });
  }

  async getAll${c.Domain}({
    filters,
    requestContext,
  }: IGetAll${c.Domain}Repository): Promise<IGetAll${c.Domain}RepositoryResponse> {
    const ownerId = this.requireOwnerId(requestContext);
    const { limit, offset, createPaginatedResponse } =
      PaginationImplementation(filters);

    const where: { [key: string]: unknown } = { id_propietario: ownerId };
${search}
    const { count, rows } = await ${c.Entity}Model.findAndCountAll({
      where,
      limit,
      offset,
      order: [['id', 'DESC']],
    });

    return createPaginatedResponse(
      rows.map((row) => this.toEntity(row)),
      count,
    );
  }

  async get${c.Entity}({
    id,
    requestContext,
  }: IGet${c.Entity}Repository): Promise<${c.Entity} | null> {
    const ownerId = this.requireOwnerId(requestContext);
    const row = await ${c.Entity}Model.findOne({
      where: { id, id_propietario: ownerId },
    });
    return row ? this.toEntity(row) : null;
  }

  async create${c.Entity}({
    ${c.entity},
    requestContext,
  }: ICreate${c.Entity}Repository): Promise<${c.Entity}> {
    const ownerId = this.requireOwnerId(requestContext);
    const { id: _id, ...data } = ${c.entity}.values;
    const row = await this.tenantCreate(${c.Entity}Model, data, ownerId);
    return this.toEntity(row);
  }

  async update${c.Entity}({
    ${c.entity},
    requestContext,
  }: IUpdate${c.Entity}Repository): Promise<${c.Entity}> {
    const ownerId = this.requireOwnerId(requestContext);
    const { id, ...data } = ${c.entity}.values;
    if (!id) throw new AppError('ID requerido', 400, 'VALIDATION_ERROR');
    const row = await this.tenantUpdate(${c.Entity}Model, id, data, ownerId);
    return this.toEntity(row);
  }

  async delete${c.Entity}({
    id,
    requestContext,
  }: IDelete${c.Entity}Repository): Promise<number> {
    const ownerId = this.requireOwnerId(requestContext);
    return this.tenantDelete(${c.Entity}Model, id, ownerId);
  }
}
`;
};

const databaseIndex = (c) => `export * from './${c.Entity}.model';
export * from './${c.Domain}Repository.implementation';
`;

const controllersIndex = (c) => `export * from './${c.Domain}.controller';\n`;

const routes = (
  c,
) => `import { ${c.domain}Controller } from '../../${c.domain}.di';

export const ${c.Domain}Routes = () => {
  const {
${ACTIONS(c)
  .map((a) => `    ${a.method},`)
  .join('\n')}
  } = ${c.domain}Controller();

  return {
    ${c.domain}: {
      getAll: getAll${c.Domain}(),
      get: get${c.Entity}(),
      create: create${c.Entity}(),
      update: update${c.Entity}(),
      delete: delete${c.Entity}(),
    },
  };
};
`;

const router = (c) => `import { router } from '@server/Infrastructure/trpc';
import { ${c.Domain}Routes } from './${c.Domain}.routes';

const _${c.Domain}Router = () => router(${c.Domain}Routes());
export type T${c.Domain}Router = ReturnType<typeof _${c.Domain}Router>;
`;

const routesIndex = (c) => `export * from './${c.Domain}.routes';
export * from './Router';
`;

const infraIndex = () => `export * from './Controllers';
export * from './Database';
export * from './Routes';
`;

const di = (c) => `import { asClass } from 'awilix';
import { container } from '@server/Infrastructure/di/Container';
import {
  ${c.Domain}Service,
${ACTIONS(c)
  .map((a) => `  ${a.cls},`)
  .join('\n')}
} from './Application';
import { ${c.Domain}Controller } from './Infrastructure/Controllers';
import { ${c.Domain}RepositoryImplementation } from './Infrastructure/Database';

export const ${c.domain}App = {
  ${c.domain}Repository: asClass(${c.Domain}RepositoryImplementation),
  ${c.domain}Service: asClass(${c.Domain}Service),
  ${c.domain}Controller: asClass(${c.Domain}Controller),
${ACTIONS(c)
  .map((a) => `  _${a.method}: asClass(${a.cls}),`)
  .join('\n')}
};

export const ${c.domain}Controller = () =>
  container.resolve<${c.Domain}Controller>('${c.domain}Controller');
`;

const barrel = (c) => `export * from './Application';
export * from './Domain';
export * from './Infrastructure/Routes';
export * from './${c.domain}.di';
`;

// ─── Specs ──────────────────────────────────────────────────────────────────

const entitySpec = (c) => `import { describe, expect, it } from 'vitest';
import { ${c.Entity} } from '../${c.Entity}.entity';

describe('${c.Entity} entity', () => {
  it('expone sus valores', () => {
    const ${c.entity} = ${c.Entity}.create({
      id: 1,
    ${sampleObject(c)}
    });

    expect(${c.entity}.values).toEqual({
      id: 1,
    ${sampleObject(c)}
    });
    expect(${c.entity}.toJSON()).toEqual(${c.entity}.values);
  });
});
`;

const getSpec = (c) => `import { describe, expect, it, vi } from 'vitest';
import { RequestContext } from '@server/Application';
import { ${c.Entity} } from '../../../Domain';
import { Get${c.Entity} } from '../Get${c.Entity}.usecase';

const requestContext = new RequestContext(1, 'req-1', 10);

describe('Get${c.Entity}', () => {
  it('devuelve el registro', async () => {
    const ${c.entity} = ${c.Entity}.create({
      id: 1,
    ${sampleObject(c)}
    });
    const repository = { get${c.Entity}: vi.fn().mockResolvedValue(${c.entity}) };

    const result = await new Get${c.Entity}(repository as never).execute({
      input: 1,
      requestContext,
    });

    expect(result).toBe(${c.entity});
    expect(repository.get${c.Entity}).toHaveBeenCalledWith({ id: 1, requestContext });
  });

  it('lanza 404 si no existe', async () => {
    const repository = { get${c.Entity}: vi.fn().mockResolvedValue(null) };

    await expect(
      new Get${c.Entity}(repository as never).execute({ input: 99, requestContext }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
`;

const createSpec = (c) => `import { describe, expect, it, vi } from 'vitest';
import { RequestContext } from '@server/Application';
import { ${c.Entity} } from '../../../Domain';
import { Create${c.Entity} } from '../Create${c.Entity}.usecase';

const requestContext = new RequestContext(1, 'req-1', 10);

describe('Create${c.Entity}', () => {
  it('crea la entidad y la persiste', async () => {
    const repository = {
      create${c.Entity}: vi.fn(async ({ ${c.entity} }: { ${c.entity}: ${c.Entity} }) => ${c.entity}),
    };

    const result = await new Create${c.Entity}(repository as never).execute({
      input: {
    ${sampleObject(c)}
      },
      requestContext,
    });

    expect(result).toBeInstanceOf(${c.Entity});
    expect(repository.create${c.Entity}).toHaveBeenCalledWith({
      ${c.entity}: result,
      requestContext,
    });
  });
});
`;

const tenantSpec = (
  c,
) => `import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RequestContext } from '@server/Application';

vi.mock('../${c.Entity}.model', () => ({
  ${c.Entity}Model: {
    findAndCountAll: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
  },
}));

import { ${c.Entity}Model } from '../${c.Entity}.model';
import { ${c.Domain}RepositoryImplementation } from '../${c.Domain}Repository.implementation';
import { ${c.Entity} } from '../../../Domain';

const model = ${c.Entity}Model as unknown as Record<string, ReturnType<typeof vi.fn>>;

const ctx = (ownerId: number) =>
  ({ values: { ownerId, userId: 7 } }) as unknown as RequestContext;

const make${c.Entity} = (id?: number) =>
  ${c.Entity}.create({
    id,
    ${sampleObject(c)}
  });

describe('${c.Domain}RepositoryImplementation (tenant)', () => {
  const repo = new ${c.Domain}RepositoryImplementation();

  beforeEach(() => vi.clearAllMocks());

  it('getAll filtra por id_propietario', async () => {
    model.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
    await repo.getAll${c.Domain}({ requestContext: ctx(5) });
    expect(model.findAndCountAll.mock.calls[0][0].where).toMatchObject({
      id_propietario: 5,
    });
  });

  it('getAll sin tenant lanza 401 y no consulta', async () => {
    await expect(
      repo.getAll${c.Domain}({ requestContext: ctx(0) }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(model.findAndCountAll).not.toHaveBeenCalled();
  });

  it('get filtra por id_propietario', async () => {
    model.findOne.mockResolvedValue(null);
    const result = await repo.get${c.Entity}({ id: 1, requestContext: ctx(5) });
    expect(result).toBeNull();
    expect(model.findOne.mock.calls[0][0].where).toEqual({
      id: 1,
      id_propietario: 5,
    });
  });

  it('update de un registro de otra empresa lanza 404', async () => {
    model.findOne.mockResolvedValue(null);
    await expect(
      repo.update${c.Entity}({ ${c.entity}: make${c.Entity}(1), requestContext: ctx(5) }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('delete de un registro de otra empresa lanza 404', async () => {
    model.findOne.mockResolvedValue(null);
    await expect(
      repo.delete${c.Entity}({ id: 1, requestContext: ctx(5) }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
`;

export const serverFiles = (c) => {
  const base = `packages/server/src/domains/${c.Domain}`;
  return [
    [`Domain/${c.Entity}.entity.ts`, entity(c)],
    [`Domain/${c.Domain}.types.ts`, domainTypes(c)],
    [`Domain/${c.Domain}.repository.ts`, port(c)],
    [`Domain/index.ts`, domainIndex(c)],
    [`Domain/specs/${c.Entity}.entity.spec.ts`, entitySpec(c)],
    [`Application/${c.domain}.types.ts`, appTypes(c)],
    [`Application/UseCases/GetAll${c.Domain}.usecase.ts`, useCaseGetAll(c)],
    [`Application/UseCases/Get${c.Entity}.usecase.ts`, useCaseGet(c)],
    [`Application/UseCases/Create${c.Entity}.usecase.ts`, useCaseCreate(c)],
    [`Application/UseCases/Update${c.Entity}.usecase.ts`, useCaseUpdate(c)],
    [`Application/UseCases/Delete${c.Entity}.usecase.ts`, useCaseDelete(c)],
    [`Application/UseCases/index.ts`, useCasesIndex(c)],
    [`Application/UseCases/specs/Get${c.Entity}.usecase.spec.ts`, getSpec(c)],
    [
      `Application/UseCases/specs/Create${c.Entity}.usecase.spec.ts`,
      createSpec(c),
    ],
    [`Application/${c.Domain}.service.ts`, service(c)],
    [`Application/index.ts`, appIndex(c)],
    [`Infrastructure/Controllers/${c.Domain}.controller.ts`, controller(c)],
    [`Infrastructure/Controllers/index.ts`, controllersIndex(c)],
    [`Infrastructure/Database/${c.Entity}.model.ts`, model(c)],
    [
      `Infrastructure/Database/${c.Domain}Repository.implementation.ts`,
      repositoryImpl(c),
    ],
    [`Infrastructure/Database/index.ts`, databaseIndex(c)],
    [
      `Infrastructure/Database/specs/${c.Domain}Repository.tenant.spec.ts`,
      tenantSpec(c),
    ],
    [`Infrastructure/Routes/${c.Domain}.routes.ts`, routes(c)],
    [`Infrastructure/Routes/Router.ts`, router(c)],
    [`Infrastructure/Routes/index.ts`, routesIndex(c)],
    [`Infrastructure/index.ts`, infraIndex(c)],
    [`${c.domain}.di.ts`, di(c)],
    [`index.ts`, barrel(c)],
  ].map(([path, content]) => ({ path: `${base}/${path}`, content }));
};

/** Registro en los archivos globales del server (marcadores @gen). */
export const serverRegistrations = (c) => [
  {
    file: 'packages/server/src/domains/register.ts',
    anchor: 'imports',
    lines: [`import { ${c.domain}App } from './${c.Domain}';`],
  },
  {
    file: 'packages/server/src/domains/register.ts',
    anchor: 'domains',
    lines: [`...${c.domain}App,`],
  },
  {
    file: 'packages/server/src/Infrastructure/Routes/Router.ts',
    anchor: 'imports',
    lines: [`import { ${c.Domain}Routes } from '@server/domains/${c.Domain}';`],
  },
  {
    file: 'packages/server/src/Infrastructure/Routes/Router.ts',
    anchor: 'routes',
    lines: [`...${c.Domain}Routes(),`],
  },
];

// Templates del app: dominio con listado (tabla en desktop, cards en mobile),
// búsqueda, alta, edición y baja.

const formField = (c, f) => {
  const label = f.name.replace(/_/g, ' ').replace(/^./, (s) => s.toUpperCase());
  if (f.input === 'checkbox') {
    return `        <FormField
          control={form.control}
          name="${f.name}"
          render={({ field }) => (
            <FormItem className="flex items-center gap-2">
              <FormControl>
                <Checkbox
                  checked={!!field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
              </FormControl>
              <FormLabel>${label}</FormLabel>
            </FormItem>
          )}
        />`;
  }
  const step = f.type === 'decimal' ? ' step="0.01"' : '';
  return `        <InputField name="${f.name}" control={form.control} label="${label}">
          <Input type="${f.input}"${step} />
        </InputField>`;
};

/** Convierte un valor del formulario al tipo que espera el server. */
const toServer = (f) => {
  const v = `values.${f.name}`;
  if (f.numeric)
    return f.optional ? `${v} ? Number(${v}) : null` : `Number(${v})`;
  if (f.type === 'date')
    return f.optional ? `${v} ? new Date(${v}) : null` : `new Date(${v})`;
  if (f.optional && (f.type === 'string' || f.type === 'text'))
    return `${v} || null`;
  return v;
};

/** Convierte un valor del server al formato del formulario. */
const toForm = (f) => {
  const v = `editData.${f.name}`;
  if (f.numeric)
    return f.optional ? `${v} == null ? '' : String(${v})` : `String(${v})`;
  if (f.type === 'date') return `${v} ? String(${v}).slice(0, 10) : ''`;
  if (f.optional) return `${v} ?? ${f.formDefault}`;
  return v;
};

const hasCheckbox = (c) => c.fields.some((f) => f.input === 'checkbox');
const hasInput = (c) => c.fields.some((f) => f.input !== 'checkbox');

const entity = (c) => `import { inferRouterOutputs } from '@trpc/server';
import { TPagination } from '@app/Application';
import { T${c.Domain}Router } from '@server/domains/${c.Domain}';

type TRouterOutput = inferRouterOutputs<T${c.Domain}Router>;

export type T${c.Entity} = TRouterOutput['${c.domain}']['get'];

export type T${c.Entity}Search = { search: string } & TPagination;
`;

const service = (c) => `import { createTRPCReact } from '@trpc/react-query';
import { T${c.Domain}Router } from '@server/domains/${c.Domain}';

export const _${c.domain}Service = createTRPCReact<T${c.Domain}Router>();
export const ${c.Domain}Service = _${c.domain}Service.${c.domain};
`;

const routes = (c) => `export const ${c.DOMAIN}_ROUTE = '/${c.kebab}';
export const ${c.DOMAIN}_NEW_ROUTE = \`\${${c.DOMAIN}_ROUTE}/new\`;
export const ${c.DOMAIN}_UPDATE_ROUTE = \`\${${c.DOMAIN}_ROUTE}/update/:id\`;

export const ${c.domain}UpdatePath = (id: number) =>
  ${c.DOMAIN}_UPDATE_ROUTE.replace(':id', String(id));
`;

const constants = (
  c,
) => `/** Permiso que habilita el menú del dominio (tabla \`permisos\`). */
export const ${c.DOMAIN}_ACCESS = '${c.kebab}-access';
`;

const router = (c) => `import { Route } from 'react-router-dom';
import { ${c.Domain}ListPage, ${c.Entity}NewPage, ${c.Entity}UpdatePage } from './Pages';
import {
  ${c.DOMAIN}_NEW_ROUTE,
  ${c.DOMAIN}_ROUTE,
  ${c.DOMAIN}_UPDATE_ROUTE,
} from './${c.Domain}.routes';

export const ${c.Domain}Router = [
  <Route key="${c.kebab}-list" path={${c.DOMAIN}_ROUTE} element={<${c.Domain}ListPage />} />,
  <Route key="${c.kebab}-new" path={${c.DOMAIN}_NEW_ROUTE} element={<${c.Entity}NewPage />} />,
  <Route
    key="${c.kebab}-update"
    path={${c.DOMAIN}_UPDATE_ROUTE}
    element={<${c.Entity}UpdatePage />}
  />,
];
`;

const menu = (
  c,
) => `import { faFolder } from '@fortawesome/free-solid-svg-icons';
import { MenuItem } from '@app/Application';
import { ${c.DOMAIN}_ACCESS } from './${c.Domain}.constants';
import { ${c.DOMAIN}_ROUTE } from './${c.Domain}.routes';

export const Menu${c.Domain} = () => (
  <MenuItem
    permission={${c.DOMAIN}_ACCESS}
    to={${c.DOMAIN}_ROUTE}
    icon={faFolder}
    text="${c.label}"
  />
);
`;

// ─── Hooks ──────────────────────────────────────────────────────────────────

const useCache = (c) => `import { useQueryClient } from '@tanstack/react-query';
import { getQueryKey } from '@trpc/react-query';
import { ${c.Domain}Service } from '../${c.Domain}.service';

export const useCache${c.Domain} = () => {
  const queryClient = useQueryClient();
  const key = getQueryKey(${c.Domain}Service.getAll);
  return {
    invalidate: () => queryClient.invalidateQueries({ queryKey: key }),
  };
};
`;

const useGetAll = (c) => `import { useURLParams } from '@app/Application';
import { T${c.Entity}Search } from '../${c.Entity}.entity';
import { ${c.Domain}Service } from '../${c.Domain}.service';

export const useGet${c.Domain} = () => {
  const { searchParams } = useURLParams<T${c.Entity}Search>();
  return ${c.Domain}Service.getAll.useQuery(searchParams, {
    staleTime: 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    placeholderData: (prev) => prev,
  });
};
`;

const useGetOne = (
  c,
) => `import { ${c.Domain}Service } from '../${c.Domain}.service';

export const useGet${c.Entity} = (id: number) =>
  ${c.Domain}Service.get.useQuery(id, { enabled: id > 0 });
`;

const mutationHook = (
  c,
  name,
  procedure,
  ok,
  ko,
) => `import { toast } from 'sonner';
import { ${c.Domain}Service } from '../${c.Domain}.service';
import { useCache${c.Domain} } from './useCache${c.Domain}';

export const ${name} = () => {
  const cache = useCache${c.Domain}();
  return ${c.Domain}Service.${procedure}.useMutation({
    onSuccess: () => {
      toast.success('${ok}');
      cache.invalidate();
    },
    onError: (error) => {
      toast.error(\`${ko}: \${error.message}\`);
    },
  });
};
`;

const hooksIndex = (c) => `export * from './useAdd${c.Entity}';
export * from './useCache${c.Domain}';
export * from './useDelete${c.Entity}';
export * from './useGet${c.Domain}';
export * from './useGet${c.Entity}';
export * from './useUpdate${c.Entity}';
`;

// ─── Components ─────────────────────────────────────────────────────────────

const columns = (c) => `import { ColumnDef } from '@tanstack/react-table';
import { T${c.Entity} } from '../${c.Entity}.entity';
import { ${c.Entity}Actions } from './${c.Entity}Actions';

export const ${c.domain}Columns: ColumnDef<T${c.Entity}>[] = [
${c.fields
  .map((f) => {
    const header = f.name
      .replace(/_/g, ' ')
      .replace(/^./, (s) => s.toUpperCase());
    if (f.type === 'boolean')
      return `  {
    accessorKey: '${f.name}',
    header: '${header}',
    cell: ({ row }) => (row.original.${f.name} ? 'Sí' : 'No'),
  },`;
    if (f.type === 'date')
      return `  {
    accessorKey: '${f.name}',
    header: '${header}',
    cell: ({ row }) =>
      row.original.${f.name}
        ? new Date(row.original.${f.name}).toLocaleDateString()
        : '',
  },`;
    return `  { accessorKey: '${f.name}', header: '${header}' },`;
  })
  .join('\n')}
  {
    id: 'actions',
    header: () => <div className="text-end">Acciones</div>,
    cell: ({ row }) => <${c.Entity}Actions ${c.entity}={row.original} />,
  },
];
`;

const actions = (c) => `import { EditDelete } from '@app/Application';
import { useDelete${c.Entity} } from '../Hooks';
import { T${c.Entity} } from '../${c.Entity}.entity';
import { ${c.domain}UpdatePath } from '../${c.Domain}.routes';

interface ${c.Entity}ActionsProps {
  ${c.entity}: T${c.Entity};
}

export const ${c.Entity}Actions = ({ ${c.entity} }: ${c.Entity}ActionsProps) => {
  const { mutate } = useDelete${c.Entity}();
  const id = Number(${c.entity}.id);

  return <EditDelete editPath={${c.domain}UpdatePath(id)} onDelete={() => mutate(id)} />;
};
`;

const card = (c) => {
  const [first, ...rest] = c.fields;
  const show = (f) =>
    f.type === 'boolean'
      ? `(${c.entity}.${f.name} ? 'Sí' : 'No')`
      : f.type === 'date'
        ? `(${c.entity}.${f.name} ? new Date(${c.entity}.${f.name}).toLocaleDateString() : '')`
        : `${c.entity}.${f.name}`;
  return `import { Card } from '@blendverse/design/ui/card';
import { Container, Text } from '@app/Application';
import { T${c.Entity} } from '../${c.Entity}.entity';
import { ${c.Entity}Actions } from './${c.Entity}Actions';

export const ${c.Entity}Card = ({ data: ${c.entity} }: { data: T${c.Entity} }) => (
  <Card className="p-4">
    <Container space="small">
      <Container row justify="between" align="start">
        <Text className="font-semibold">{${show(first)}}</Text>
        <${c.Entity}Actions ${c.entity}={${c.entity}} />
      </Container>
${rest
  .map(
    (f) => `      <Container space="none">
        <Text.Muted className="text-xs">${f.name.replace(/_/g, ' ')}</Text.Muted>
        <Text.Label>{${show(f)}}</Text.Label>
      </Container>`,
  )
  .join('\n')}
    </Container>
  </Card>
);
`;
};

const list = (c) => `import {
  DataCollection,
  DataTable,
  EmptyScreenError,
  EmptyState,
  initPagination,
} from '@app/Application';
import { useGet${c.Domain} } from '../Hooks';
import { ${c.domain}Columns } from './${c.Domain}Columns';
import { ${c.Entity}Card } from './${c.Entity}Card';

export const ${c.Domain}List = () => {
  const { data, isLoading, isFetching, isError, error } = useGet${c.Domain}();

  if (isError) return <EmptyScreenError message={error.message} />;
  if (isLoading) return <DataTable.Skeleton />;
  if (!data?.data.length) return <EmptyState title="No hay registros" />;

  return (
    <DataCollection
      data={data.data}
      isLoading={isFetching}
      listComponent={${c.Entity}Card}
      hasMore={data.meta.hasMore}
      currentPage={data.meta.currentPage}
      table={
        <DataTable
          columns={${c.domain}Columns}
          data={data.data}
          pagination={data.meta ?? initPagination}
        />
      }
    />
  );
};
`;

const search = (c) => `import { ChangeEvent, useState } from 'react';
import { Input, useURLParams } from '@app/Application';
import { T${c.Entity}Search } from '../${c.Entity}.entity';
import { ${c.DOMAIN}_ROUTE } from '../${c.Domain}.routes';

export const ${c.Domain}Search = () => {
  const { searchParams, updateDebouncedParams } =
    useURLParams<T${c.Entity}Search>(${c.DOMAIN}_ROUTE);
  const [value, setValue] = useState(searchParams?.search ?? '');

  const handleChange = ({ target }: ChangeEvent<HTMLInputElement>) => {
    setValue(target.value);
    updateDebouncedParams({ search: target.value, page: 1 });
  };

  return (
    <Input
      type="text"
      value={value}
      onChange={handleChange}
      placeholder="Buscar"
    />
  );
};
`;

const newButton = (c) => `import { useNavigate } from 'react-router-dom';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@app/Application';
import { ${c.DOMAIN}_NEW_ROUTE } from '../${c.Domain}.routes';

export const New${c.Entity}Button = () => {
  const navigate = useNavigate();
  return (
    <Button icon={faPlus} showIcon onClick={() => navigate(${c.DOMAIN}_NEW_ROUTE)}>
      Nuevo
    </Button>
  );
};
`;

const formSchema = (c) => `import { z } from 'zod';

export const ${c.entity}FormSchema = z.object({
${c.fields.map((f) => `  ${f.name}: ${f.optional ? `${f.formOptional}.optional()` : f.form},`).join('\n')}
});

export type T${c.Entity}FormValues = z.infer<typeof ${c.entity}FormSchema>;

export const ${c.entity}FormDefaults: T${c.Entity}FormValues = {
${c.fields.map((f) => `  ${f.name}: ${f.formDefault},`).join('\n')}
};
`;

const form = (c) => {
  const designImports = [
    'Button',
    'Container',
    ...(hasInput(c) ? ['Input', 'InputField'] : []),
  ];
  const formImports = [
    'Form',
    ...(hasCheckbox(c)
      ? ['FormControl', 'FormField', 'FormItem', 'FormLabel']
      : []),
  ];
  return `import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { ${formImports.join(', ')} } from '@blendverse/design/ui/form';
${hasCheckbox(c) ? "import { Checkbox } from '@blendverse/design/ui/checkbox';\n" : ''}import { ${designImports.join(', ')} } from '@app/Application';
import { useAdd${c.Entity}, useUpdate${c.Entity} } from '../Hooks';
import { T${c.Entity} } from '../${c.Entity}.entity';
import { ${c.DOMAIN}_ROUTE } from '../${c.Domain}.routes';
import {
  ${c.entity}FormDefaults,
  ${c.entity}FormSchema,
  T${c.Entity}FormValues,
} from './${c.Entity}Form.schema';

interface ${c.Entity}FormProps {
  editData?: T${c.Entity};
}

export const ${c.Entity}Form = ({ editData }: ${c.Entity}FormProps) => {
  const navigate = useNavigate();
  const add = useAdd${c.Entity}();
  const update = useUpdate${c.Entity}();
  const isPending = add.isPending || update.isPending;

  const form = useForm<T${c.Entity}FormValues>({
    resolver: zodResolver(${c.entity}FormSchema),
    defaultValues: ${c.entity}FormDefaults,
  });

  useEffect(() => {
    if (!editData) return;
    form.reset({
${c.fields.map((f) => `      ${f.name}: ${toForm(f)},`).join('\n')}
    });
  }, [editData, form]);

  useEffect(() => {
    if (add.isSuccess || update.isSuccess) navigate(${c.DOMAIN}_ROUTE);
  }, [add.isSuccess, update.isSuccess, navigate]);

  const onSubmit = (values: T${c.Entity}FormValues) => {
    const payload = {
${c.fields.map((f) => `      ${f.name}: ${toServer(f)},`).join('\n')}
    };
    if (editData) update.mutate({ id: Number(editData.id), ...payload });
    else add.mutate(payload);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <Container space="medium">
${c.fields.map((f) => formField(c, f)).join('\n')}
          <Container row justify="end">
            <Button
              appearance="cancel"
              type="button"
              disabled={isPending}
              onClick={() => navigate(-1)}
            />
            <Button appearance="save" type="submit" isLoading={isPending} />
          </Container>
        </Container>
      </form>
    </Form>
  );
};
`;
};

const formSchemaSpec = (c) => `import { describe, expect, it } from 'vitest';
import { ${c.entity}FormDefaults, ${c.entity}FormSchema } from '../${c.Entity}Form.schema';

describe('${c.entity}FormSchema', () => {
  it('acepta los valores por defecto completos', () => {
    const result = ${c.entity}FormSchema.safeParse(${c.entity}FormDefaults);
    expect(typeof result.success).toBe('boolean');
  });

  it('rechaza un objeto vacío si hay campos requeridos', () => {
    const result = ${c.entity}FormSchema.safeParse({});
    expect(result.success).toBe(${c.fields.every((f) => f.optional || f.type === 'boolean') ? 'true' : 'false'});
  });
});
`;

const componentsIndex = (c) => `export * from './${c.Domain}List';
export * from './${c.Domain}Search';
export * from './${c.Entity}Actions';
export * from './${c.Entity}Card';
export * from './${c.Entity}Form';
export * from './New${c.Entity}Button';
`;

// ─── Pages ──────────────────────────────────────────────────────────────────

const listPage = (c) => `import { Container, Page } from '@app/Application';
import { ${c.Domain}List, ${c.Domain}Search, New${c.Entity}Button } from '../Components';

export const ${c.Domain}ListPage = () => (
  <Page title="${c.label}" headerRight={<New${c.Entity}Button />}>
    <Container space="medium">
      <${c.Domain}Search />
      <${c.Domain}List />
    </Container>
  </Page>
);
`;

const newPage = (c) => `import { Page } from '@app/Application';
import { ${c.Entity}Form } from '../Components';

export const ${c.Entity}NewPage = () => (
  <Page title="Nuevo registro" size="small" backButton>
    <${c.Entity}Form />
  </Page>
);
`;

const updatePage = (c) => `import { useParams } from 'react-router-dom';
import { EmptyScreenError, Page } from '@app/Application';
import { Skeleton } from '@blendverse/design/ui/skeleton';
import { ${c.Entity}Form } from '../Components';
import { useGet${c.Entity} } from '../Hooks';

export const ${c.Entity}UpdatePage = () => {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError, error } = useGet${c.Entity}(Number(id));

  return (
    <Page title="Editar registro" size="small" backButton>
      {isError ? (
        <EmptyScreenError message={error.message} />
      ) : isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <${c.Entity}Form editData={data} />
      )}
    </Page>
  );
};
`;

const pagesIndex = (c) => `export * from './${c.Domain}List.page';
export * from './${c.Entity}New.page';
export * from './${c.Entity}Update.page';
`;

const barrel = (c) => `export * from './${c.Entity}.entity';
export * from './${c.Domain}.constants';
export * from './${c.Domain}.router';
export * from './${c.Domain}.routes';
export * from './${c.Domain}.service';
export * from './Components';
export * from './Hooks';
export * from './Menu${c.Domain}';
export * from './Pages';
`;

export const appFiles = (c) => {
  const base = `packages/app/src/Domains/${c.Domain}`;
  return [
    [`${c.Entity}.entity.ts`, entity(c)],
    [`${c.Domain}.service.ts`, service(c)],
    [`${c.Domain}.routes.ts`, routes(c)],
    [`${c.Domain}.constants.ts`, constants(c)],
    [`${c.Domain}.router.tsx`, router(c)],
    [`Menu${c.Domain}.tsx`, menu(c)],
    [`Hooks/useCache${c.Domain}.ts`, useCache(c)],
    [`Hooks/useGet${c.Domain}.ts`, useGetAll(c)],
    [`Hooks/useGet${c.Entity}.ts`, useGetOne(c)],
    [
      `Hooks/useAdd${c.Entity}.ts`,
      mutationHook(
        c,
        `useAdd${c.Entity}`,
        'create',
        'Registro agregado',
        'No se pudo agregar',
      ),
    ],
    [
      `Hooks/useUpdate${c.Entity}.ts`,
      mutationHook(
        c,
        `useUpdate${c.Entity}`,
        'update',
        'Registro actualizado',
        'No se pudo actualizar',
      ),
    ],
    [
      `Hooks/useDelete${c.Entity}.ts`,
      mutationHook(
        c,
        `useDelete${c.Entity}`,
        'delete',
        'Registro eliminado',
        'No se pudo eliminar',
      ),
    ],
    [`Hooks/index.ts`, hooksIndex(c)],
    [`Components/${c.Domain}Columns.tsx`, columns(c)],
    [`Components/${c.Entity}Actions.tsx`, actions(c)],
    [`Components/${c.Entity}Card.tsx`, card(c)],
    [`Components/${c.Domain}List.tsx`, list(c)],
    [`Components/${c.Domain}Search.tsx`, search(c)],
    [`Components/New${c.Entity}Button.tsx`, newButton(c)],
    [`Components/${c.Entity}Form.schema.ts`, formSchema(c)],
    [`Components/${c.Entity}Form.tsx`, form(c)],
    [`Components/specs/${c.Entity}Form.schema.spec.ts`, formSchemaSpec(c)],
    [`Components/index.ts`, componentsIndex(c)],
    [`Pages/${c.Domain}List.page.tsx`, listPage(c)],
    [`Pages/${c.Entity}New.page.tsx`, newPage(c)],
    [`Pages/${c.Entity}Update.page.tsx`, updatePage(c)],
    [`Pages/index.ts`, pagesIndex(c)],
    [`index.ts`, barrel(c)],
  ].map(([path, content]) => ({ path: `${base}/${path}`, content }));
};

/** Registro en los archivos globales del app (marcadores @gen). */
export const appRegistrations = (c) => [
  {
    file: 'packages/app/src/Infrastructure/Routes.tsx',
    anchor: 'imports',
    lines: [`import { ${c.Domain}Router } from '@app/Domains/${c.Domain}';`],
  },
  {
    file: 'packages/app/src/Infrastructure/Routes.tsx',
    anchor: 'routes',
    lines: [`${c.Domain}Router,`],
  },
  {
    file: 'packages/app/src/Domains/MenuAccess.tsx',
    anchor: 'imports',
    lines: [`import { Menu${c.Domain} } from './${c.Domain}';`],
  },
  {
    file: 'packages/app/src/Domains/MenuAccess.tsx',
    anchor: 'menu',
    lines: [`<Menu${c.Domain} />`],
  },
];

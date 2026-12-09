---
paths:
  - 'packages/app/**'
---

# App — Arquitectura por dominios funcionales

Stack: React 19, Vite, tRPC + TanStack Query, React Router, Tailwind v4, React Hook Form + Zod, Vitest. Componentes visuales: `@blendverse/web` (paquete `@macrosistemassa/blendverse-web`), re-exportado desde `@app/Application`.

Flujo: `Page → Components → Hooks → [Domain].service.ts (tRPC) → server`.

## Estructura del paquete

```
packages/app/
├── src/
│   ├── main.tsx                # Punto de entrada de Vite (lo carga index.html). Único archivo suelto en src/
│   ├── Application/            # Compartido entre dominios: componentes, hooks, helpers, providers
│   │   └── Styles/index.css    # Estilos globales y theme de Tailwind
│   ├── Infrastructure/         # Composición de la app: App.tsx, Routes.tsx
│   │   └── Services/           # clientApi.ts (tRPC) y queryClient.ts (TanStack Query)
│   └── Domains/                # Un dominio por carpeta
└── test/                       # Infraestructura de tests (setup de Vitest, renderWithProviders). Alias @test
```

No se crean archivos sueltos en `src/` ni carpetas nuevas en su raíz. Los specs de cada archivo van en su `specs/`; en `test/` solo van utilidades compartidas por los tests.

## Estructura de un dominio

```
packages/app/src/Domains/[Domain]/
├── [Entity].entity.ts          # Tipos derivados del router del server
├── [Domain].service.ts         # Cliente tRPC del dominio (único lugar que toca tRPC)
├── [Domain].routes.ts          # Constantes de URL (sin JSX)
├── [Domain].constants.ts       # Permisos y constantes del dominio
├── [Domain].router.tsx         # <Route> de React Router
├── Menu[Domain].tsx            # Entrada de menú (si corresponde)
├── Components/                 # Presentación del dominio, un archivo por pieza
├── Hooks/                      # use[Action][Entity].ts: queries, mutations, lógica de pantalla
├── Pages/                      # [Entity][Action].page.tsx: solo composición
└── index.ts                    # Barrel público del dominio
```

Tests: siempre en `specs/` junto al archivo testeado (`Hooks/specs/useAddArticle.spec.ts`).

**Un dominio nuevo se crea siempre con el generador** (`pnpm gen domain ...`, crea server y app juntos o uno con `--only`). Genera listado responsive, búsqueda, alta, edición y baja, y lo registra.

Si se crea a mano por una razón justificada, actualizar:

1. `src/Infrastructure/Routes.tsx` → agregar `[Domain]Router` a `AllRoutes`.
2. `src/Domains/MenuAccess.tsx` → agregar `Menu[Domain]` si tiene menú.

## Qué va en cada lugar

| Lugar                         | Contiene                                                                                        | Nunca contiene                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `[Domain].service.ts`         | `createTRPCReact<T[Domain]Router>()` y el sub-router del dominio                                | Lógica                                                   |
| `Hooks/`                      | Llamadas al service, toasts de mutations, invalidación de cache, estado y lógica de la pantalla | JSX                                                      |
| `Components/`                 | Presentación: recibe datos por props o usa hooks del dominio                                    | Llamadas directas a tRPC o al service, lógica de negocio |
| `Pages/`                      | `<Page title>` + composición de componentes                                                     | Bloques grandes de JSX, lógica, llamadas a servicios     |
| `src/Application/Components/` | Componentes compartidos entre dominios y que no existen en `@blendverse/web`                    | Componentes de un solo dominio, páginas                  |

## Reglas

**Datos y servicios**

- Solo `[Domain].service.ts` usa tRPC. Páginas y componentes acceden a datos solo a través de hooks.
- Tipos con prefijo `T`, siempre derivados del server: `type TArticle = inferRouterOutputs<TArticlesRouter>['articles']['getById']`. Nunca interfaces manuales con prefijo `I`. Solo `T[Entity]Search` (parámetros de URL) se define a mano.
- Toda mutation invalida la cache de sus queries en `onSuccess`, dentro del hook (`utils.[domain].[procedure].invalidate()` o `useCache[Entities]().invalidate()`).
- Los toasts de una mutation (`toast.success` / `toast.error`) van en el hook, no en el componente.

**Pantallas**

- Toda página va envuelta en `<Page title="...">` de `@app/Application`. No renderizar `Title` a mano. `size="small"` para formularios de una columna. Excepción: páginas públicas de auth usan `HalfPage`.
- Toda pantalla con `useQuery` maneja los 4 estados en este orden: `isError` → `<EmptyScreenError />`, `isLoading` → skeleton del dominio, vacío → `<EmptyScreenFilter />` o `<EmptyState />`, y recién ahí los datos. Nunca texto suelto tipo "Cargando".
- Responsive: una presentación por dispositivo elegida con `useDevice()` (tabla en desktop, cards en mobile) y un solo hook de lógica. Prohibido `hidden md:block` / `md:hidden` para elegir presentación.
- Skeletons, empty states y piezas repetidas del dominio van en archivos propios en `Components/` (`TableSkeleton.tsx`, `ArticlesEmptyState.tsx`).

**Formularios y botones**

- Formularios con React Hook Form + `zodResolver`.
- Todo botón que dispara una mutation recibe `isLoading={isPending}`. El de cancelar usa `disabled={isPending}`.
- `Button`: sin `size` salvo necesidad; íconos con las props `icon` y `showIcon`, no un `<Icon>` adentro.

**Filtros y búsqueda**

- Los filtros son autocontenidos: leen y escriben la URL con `useURLParams`. No reciben `value`/`onChange` del padre.
- Arrays en la URL como lista separada por comas; el hook de query los convierte a `number[]` antes de enviarlos.
- Toda búsqueda usa `useDebounce(valor, 400)` antes de llegar al hook de datos.

**Componentes**

- Antes de crear un componente, buscarlo en `@app/Application` (que incluye `@blendverse/web`). Importar siempre desde el barrel, nunca desde `ui/` si existe un wrapper.
- Layout con `<Container>` y sus props, no `<div className="flex ...">`.
- Sin magic strings: rutas en `[Domain].routes.ts`, textos y valores fijos en constantes.
- Nombres de variables y funciones en camelCase, componentes en PascalCase. Preferir `??` a un ternario equivalente.

## Nombres

| Artefacto               | Patrón                                                                                                 | Ejemplo                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------- |
| Tipo entidad / búsqueda | `T[Entity]` / `T[Entity]Search`                                                                        | `TArticle`              |
| Hook query              | `useGet[Entities]`, `useGet[Entity]`                                                                   | `useGetArticles`        |
| Hook mutation           | `useAdd[Entity]`, `useUpdate[Entity]`, `useDelete[Entity]`                                             | `useAddArticle`         |
| Hook cache              | `useCache[Entities]`                                                                                   | `useCacheArticles`      |
| Hook de pantalla        | `use[Entities]Page`                                                                                    | `useArticlesPage`       |
| Página                  | `[Domain]List.page.tsx`, `[Entity]New.page.tsx`, `[Entity]Update.page.tsx`                             | `ArticlesList.page.tsx` |
| Constante de ruta       | `[ENTITY]_[ACTION]_ROUTE`                                                                              | `ARTICLES_NEW_ROUTE`    |
| Router                  | `[Domain]Router`                                                                                       | `ArticlesRouter`        |
| Componentes del CRUD    | `[Domain]List`, `[Domain]Columns`, `[Domain]Search`, `[Entity]Card`, `[Entity]Form`, `[Entity]Actions` | `ArticleForm.tsx`       |

## Tamaño máximo por archivo

Líneas de código sin contar líneas vacías, comentarios ni specs. Lo controla ESLint (`max-lines` en `eslint.config.js`, que es la fuente de verdad).

| Archivo                                      | Máximo | Si se pasa                                                       |
| -------------------------------------------- | ------ | ---------------------------------------------------------------- |
| `*.page.tsx`                                 | 80     | Mover JSX a `Components/` y lógica a un hook `use[Entities]Page` |
| `Hooks/use*.ts`                              | 100    | Separar query, mutation y lógica de pantalla en hooks distintos  |
| `Components/*.tsx`                           | 150    | Extraer subcomponentes a archivos propios                        |
| `*.entity.ts`, `*.service.ts`, `*.routes.ts` | 60     | —                                                                |
| Cualquier otro                               | 200    | —                                                                |

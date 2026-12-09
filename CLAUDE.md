# Blendverse — base de proyectos Macrosistemas

Monorepo TypeScript con pnpm workspaces. Monolito modular con DDD y arquitectura hexagonal, multi-tenant (una base, muchas empresas).

- `packages/server`: Express 5, tRPC v11, Sequelize v6 (MySQL), Awilix. Dominios en `src/domains/[Domain]/`.
- `packages/app`: React 19, Vite, TanStack Query, React Router, Tailwind v4, `@blendverse/web`. Dominios en `src/Domains/[Domain]/`.

Las reglas de cada paquete están en `.claude/rules/server.md` y `.claude/rules/app.md` y se cargan solas al tocar archivos de ese paquete. Son obligatorias.

## Rama base

La rama `macrosistemas` de este repo es la base de todos los productos (gestDoc, macrogest-core, macro-e-commerce). Cada producto la trae con merge (`pnpm update-framework`).

- Todo cambio genérico (arquitectura, seguridad, infraestructura, componentes sin reglas de negocio, configuración de IA) se hace primero acá y después se mergea en cada producto.
- Nunca copiar código genérico a mano entre repos: rompe la historia común y genera conflictos en cada merge.
- Nada específico de un producto entra en esta rama.

## Comandos

Requiere Node 22 (`.nvmrc`) y pnpm. La instalación necesita un token de GitHub Packages en `~/.npmrc` para `@macrosistemassa/blendverse-web`.

| Comando                                                | Uso                                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------------------- |
| `pnpm app:dev` / `pnpm server:dev`                     | Desarrollo                                                                |
| `pnpm --filter server test` / `pnpm --filter app test` | Tests (Vitest)                                                            |
| `pnpm --filter server exec tsc -b`                     | Typecheck del server (correrlo antes del typecheck del app)               |
| `pnpm --filter app tsc`                                | Typecheck del app                                                         |
| `pnpm lint`                                            | ESLint de server y app                                                    |
| `pnpm build`                                           | Build completo                                                            |
| `pnpm arch`                                            | Audita carpetas y nombres de todos los dominios                           |
| `pnpm gen domain ...`                                  | Genera un dominio CRUD completo (server + app). `pnpm gen` muestra el uso |

Durante el desarrollo, correr los checks acotados a lo tocado (`pnpm --filter server exec vitest related --run <archivos>`).

## Controles automáticos

- Después de cada edición, un hook (`.claude/hooks/check-edit.mjs`) verifica la ubicación del archivo (`scripts/arch/audit.mjs`) y corre ESLint, que incluye el tamaño máximo. Si falla, el error vuelve a Claude y hay que corregirlo antes de seguir.
- Los mismos controles corren con `pnpm arch` y `pnpm lint`.

## Flujo de desarrollo

Para cualquier funcionalidad o cambio que no sea trivial, usar `/blendverse <qué desarrollar>` (`.claude/skills/blendverse/`):

1. Evaluación funcional (reglas de negocio, permisos, casos borde, criterios de aceptación).
2. Análisis técnico: diagramas, contratos y plan de estructura (archivo, capa, responsabilidad, tamaño, generador), con las rutas validadas por el auditor.
3. Aprobación del usuario antes de escribir código.
4. Implementación por olas con los workers `blendverse-sonnet` y `blendverse-haiku` (`.claude/agents/`), con hasta 3 ciclos de corrección por tarea.
5. QA (typecheck, lint, `pnpm arch`, tests) y revisión con `blendverse-reviewer`.

Skills de conocimiento, que se cargan cuando el tema aparece: `blendverse-cross-domain`, `blendverse-sequelize`, `blendverse-email`, `blendverse-tests`.

## Reglas que no se negocian

1. Un dominio nuevo se crea con `pnpm gen domain`, nunca a mano.
2. Cada archivo va en la carpeta y con el nombre que definen las reglas del paquete. Si no encaja en ninguna, preguntar antes de inventar una ubicación.
3. Respetar el tamaño máximo por tipo de archivo definido en las reglas. Si un archivo lo supera, dividirlo antes de seguir.
4. Multi-tenant: `ownerId` sale solo del JWT; todo repositorio de datos de empresa extiende `TenantAwareRepository`.
5. Un dominio no importa internos de otro: usa casos de uso del dominio dueño por inyección (server) u hooks exportados (app).
6. Tests en carpetas `specs/` junto al archivo testeado.
7. Sin magic strings; constantes en el dominio.
8. Commits con Conventional Commits (`<type>(<scope>): <subject>`, body con líneas de hasta 100 caracteres), sin atribución de IA y nunca con `--no-verify`.
9. Responder en español.

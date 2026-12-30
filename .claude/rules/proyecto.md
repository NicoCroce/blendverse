# Ficha del proyecto

Datos que comparten `/analyze`, `/code` y los revisores. Se edita en `ai-kit/shared/rules/proyecto.md` del contenedor y se reparte a cada repositorio. Sin credenciales ni datos personales.

## Repositorios

El contenedor es la carpeta que tiene `ai-kit/repos.json`. Ahí está dónde queda cada repositorio.

| Repositorio        | Qué es                                                                  | Rama principal  |
| ------------------ | ----------------------------------------------------------------------- | --------------- |
| `blendverse`       | Base de todos los productos: arquitectura, infraestructura y tooling    | `macrosistemas` |
| `gestDoc`          | Documentos, recibos y licencias de empleados                            | `main`          |
| `macrogest-core`   | Administración de artículos, precios, clientes y pedidos                | `main`          |
| `macro-e-commerce` | Tienda B2B. Solo consulta: los datos se editan en `macrogest-core`      | `main`          |
| `backoffice`       | Administra empresas, usuarios, roles y funcionalidades de los productos | `main`          |
| `macro-ui`         | Componentes compartidos, publicados como `@blendverse/web`              | `main`          |

Los cinco primeros tienen la misma arquitectura: `.claude/rules/{server,app}.md`.

## Dónde va cada cambio

1. **Genérico** (arquitectura, seguridad, infraestructura, tooling): primero en `blendverse`, rama `macrosistemas`, y de ahí a los productos con `pnpm update-framework`. Ese PR va con merge commit, nunca con squash.
2. **Componente, hook o helper visual sin negocio:** en `macro-ui`, con una versión nueva del paquete. La publica el responsable.
3. **De un solo producto:** en su repositorio.
4. **Configuración de IA** (`.claude/{skills,agents,rules,hooks}` y `scripts/ci/` que figuran en `.claude/ai-kit.json`): solo en `ai-kit/` del contenedor. Editarla en un repositorio da conflicto en la próxima distribución.

**Orden si cruza repositorios:** `blendverse` o `macro-ui` → `macrogest-core`, que define el contrato → quien lo consume (`macro-e-commerce`).

## Comandos

En los repositorios con arquitectura blendverse, desde su raíz y con el Node de `.nvmrc`:

| Para              | Comando                                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| Instalar          | `pnpm install`                                                                                     |
| Chequeo completo  | `pnpm --filter server exec tsc -b`, `pnpm --filter app tsc`, `pnpm lint`, `pnpm arch`, `pnpm test` |
| Server en local   | En `packages/server`: `node ../../scripts/ci/with-local-db.mjs -- pnpm dev`                        |
| App en local      | `VITE_URL_SERVER=http://localhost:<puerto del server> pnpm app:dev`                                |
| Prueba de humo    | `pnpm test:e2e`, solo si el flujo tiene un test                                                    |
| Cambio en la base | Script en `scripts/sql/` (skill `blendverse-sql`). Lo corre el responsable                         |

Puertos (server / app), sin repetir: gestDoc 5500/5173, macro-e-commerce 5501/5174, macrogest-core 5502/5175, backoffice 5600/5273, blendverse 5503/5176. La fuente es `puertos` en `ai-kit/repos.json`.

Todo junto: `./menu 10` en el contenedor, o `./menu 10 <producto...>`. Sin `.env.pruebas` usa el `.env`, que llega a producción: para probar, comprobar antes que exista.

1. `pnpm server:dev` **no sirve para probar**: abre un túnel a la base de producción.
2. **No hay una base local armada ni usuarios de prueba.** `with-local-db.mjs` necesita `packages/server/.env.pruebas`; si falta, se le pide al responsable. Las URL de servicios van a `localhost` (`CORE_BASE_URL` no puede quedar vacía): la tienda crea los pedidos en `CORE_BASE_URL`, así que probarla requiere un `macrogest-core` local.
3. Varios productos ya tienen desvíos de `pnpm lint` y `pnpm arch`. Lo que se exige es **no sumar ninguno**: comparar contra la rama principal.
4. Las skills `blendverse-*` citan archivos de la base. Si el producto no tiene uno, imitar el más parecido del producto; si no alcanza, leerlo en `blendverse`, rama `macrosistemas` (`gh api` o un clon temporal: no todos lo tienen en el contenedor).

En `macro-ui`: `pnpm tsc` y `pnpm build`.

## Roles y responsable

1. **Roles:** `Full Admin` (uso interno de Macrosistemas, administra todas las empresas; qué dominios son globales lo dice el `CLAUDE.md` de cada producto), `Administrador` (modifica solo su empresa) y `Default`.
2. **Responsable de las zonas rojas:** Nicolás Croce (`NicoCroce` en GitHub).

## Git y deploy

1. Los repositorios están en GitHub. Los PR se abren con `gh`.
2. Ningún repositorio tiene CI: los controles se corren en local y su resultado va en el PR.
3. Mergear a la rama principal no despliega nada.
4. **gestDoc**, **macrogest-core** y **macro-e-commerce** se despliegan con `./menu 11` en el contenedor, que corre el `scripts/deploy.sh` de cada uno (tiene `--dry-run` y `rollback`). **backoffice** no tiene script: lo hace el responsable.

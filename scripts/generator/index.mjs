#!/usr/bin/env node
// Generador de código de la arquitectura Macrosistemas.
//
//   pnpm gen domain <Domain> --entity <Entity> --table <tabla> --fields "<campos>"
//                   [--label "Título"] [--only server|app] [--dry-run]
//
// Ejemplo:
//   pnpm gen domain Articles --entity Article --table articulos \
//     --fields "nombre:string,precio:decimal,activo:boolean,observaciones:text?"
//
// Tipos de campo: string, text, int, decimal, boolean, date. Sufijo `?` = opcional.
// Los nombres de campo son los de la columna (snake_case). `id` e
// `id_propietario` los agrega el generador.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildContext, insertBeforeAnchor, writeAll } from './lib.mjs';
import { appFiles, appRegistrations } from './templates/app.mjs';
import { serverFiles, serverRegistrations } from './templates/server.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const USAGE = `Uso:
  pnpm gen domain <Domain> --entity <Entity> --table <tabla> --fields "<campos>"
                  [--label "Título"] [--only server|app] [--dry-run]

Ejemplo:
  pnpm gen domain Articles --entity Article --table articulos \\
    --fields "nombre:string,precio:decimal,activo:boolean,observaciones:text?"

Tipos: string, text, int, decimal, boolean, date. Sufijo ? = opcional.`;

const parseArgs = (argv) => {
  const [command, name, ...rest] = argv;
  const opts = {};
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (!arg.startsWith('--')) throw new Error(`Argumento inesperado: ${arg}`);
    const key = arg.slice(2);
    if (key === 'dry-run') opts.dryRun = true;
    else opts[key] = rest[++i];
  }
  return { command, name, opts };
};

const run = () => {
  const { command, name, opts } = parseArgs(process.argv.slice(2));
  if (command !== 'domain' || !name) {
    console.log(USAGE);
    process.exit(command ? 1 : 0);
  }
  if (opts.only && !['server', 'app'].includes(opts.only))
    throw new Error('--only acepta "server" o "app".');

  const ctx = buildContext({
    domain: name,
    entity: opts.entity,
    table: opts.table,
    fields: opts.fields,
    label: opts.label,
  });

  const withServer = opts.only !== 'app';
  const withApp = opts.only !== 'server';

  const files = [
    ...(withServer ? serverFiles(ctx) : []),
    ...(withApp ? appFiles(ctx) : []),
  ];
  const registrations = [
    ...(withServer ? serverRegistrations(ctx) : []),
    ...(withApp ? appRegistrations(ctx) : []),
  ];

  // Nunca pisar un dominio existente.
  const domainDirs = [
    withServer && `packages/server/src/domains/${ctx.Domain}`,
    withApp && `packages/app/src/Domains/${ctx.Domain}`,
  ].filter(Boolean);
  const existing = domainDirs.filter((d) => existsSync(join(ROOT, d)));
  if (existing.length)
    throw new Error(
      `Ya existe: ${existing.join(', ')}. El generador no modifica dominios existentes.`,
    );

  // Calcular todos los registros antes de escribir nada: si un marcador
  // falta, no se escribe ningún archivo.
  const patched = new Map();
  for (const { file, anchor, lines } of registrations) {
    const filePath = join(ROOT, file);
    if (!existsSync(filePath)) throw new Error(`No existe ${file}.`);
    const content =
      patched.get(filePath)?.content ?? readFileSync(filePath, 'utf8');
    patched.set(filePath, {
      filePath,
      content: insertBeforeAnchor(content, file, anchor, lines),
    });
  }

  const created = files.map((f) => f.path);
  const modified = [...patched.keys()].map((p) => p.replace(`${ROOT}/`, ''));

  if (opts.dryRun) {
    console.log(`[dry-run] Se crearían ${created.length} archivos:`);
    created.forEach((p) => console.log(`  + ${p}`));
    console.log('[dry-run] Se modificarían:');
    modified.forEach((p) => console.log(`  ~ ${p}`));
    return;
  }

  for (const { path, content } of files) {
    const abs = join(ROOT, path);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  writeAll([...patched.values()]);

  execFileSync(
    'npx',
    ['prettier', '--write', '--log-level', 'warn', ...created, ...modified],
    {
      cwd: ROOT,
      stdio: 'inherit',
    },
  );

  console.log(`Dominio ${ctx.Domain} generado: ${created.length} archivos.`);
  modified.forEach((p) => console.log(`  ~ ${p}`));
  console.log(`
Pendiente (no lo hace el generador):
  1. Crear la tabla \`${ctx.table}\` con \`id\`, \`id_propietario\` y los campos (script SQL en scripts/sql/).
${withApp ? `  2. Crear el permiso \`${ctx.kebab}-access\` en \`permisos\` y asignarlo, o el menú no aparece.\n` : ''}  Checks: pnpm --filter server exec tsc -b && pnpm --filter app tsc && pnpm lint`);
};

try {
  run();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}

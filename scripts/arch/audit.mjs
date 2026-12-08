#!/usr/bin/env node
// Auditor de estructura: verifica que cada archivo de un dominio esté en la
// carpeta correcta y con el nombre que definen .claude/rules/{server,app}.md.
//
//   node scripts/arch/audit.mjs check <archivo> [archivo...]   # archivos puntuales
//   node scripts/arch/audit.mjs scan                            # todos los dominios
//
// Sale con código 1 si hay desvíos. El tamaño de los archivos lo controla
// ESLint (`max-lines` en eslint.config.js).

import { readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const SERVER_DOMAINS = 'packages/server/src/domains/';
const APP_DOMAINS = 'packages/app/src/Domains/';

const P = '[A-Z][A-Za-z0-9]*'; // PascalCase
const C = '[a-z][A-Za-z0-9]*'; // camelCase

/**
 * Ubicaciones permitidas, relativas a la carpeta del dominio.
 * `hint` explica dónde va el archivo cuando no coincide con nada.
 */
const SERVER_RULES = [
  [`index\\.ts`],
  [`${C}\\.di\\.ts`],
  [`Domain/index\\.ts`],
  [`Domain/${P}\\.(entity|repository|types|constants)\\.ts`],
  [`Domain/ValueObjects/(index|${P}\\.value)\\.ts`],
  [`Application/index\\.ts`],
  [`Application/${C}\\.types\\.ts`],
  [`Application/${P}\\.service\\.ts`],
  [`Application/UseCases/index\\.ts`],
  [`Application/UseCases/${P}\\.usecase\\.ts`],
  [`Infrastructure/index\\.ts`],
  [`Infrastructure/Controllers/(index|${P}\\.controller)\\.ts`],
  [`Infrastructure/Database/(index|Relations)\\.ts`],
  [`Infrastructure/Database/${P}\\.(model|mapper)\\.ts`],
  [`Infrastructure/Database/${P}Repository\\.implementation\\.ts`],
  [`Infrastructure/Routes/(index|Router)\\.ts`],
  [`Infrastructure/Routes/${P}\\.routes\\.ts`],
].map(([re]) => new RegExp(`^${re}$`));

const APP_RULES = [
  [`index\\.ts`],
  [`${P}\\.(entity|service|routes|constants)\\.ts`],
  [`${P}\\.router\\.tsx`],
  [`Menu${P}\\.tsx`],
  [`Components/(.+/)?index\\.ts`],
  [`Components/(.+/)?${P}\\.tsx`],
  [`Components/(.+/)?${C}\\.(schema|types|constants)\\.ts`],
  [`Components/(.+/)?${P}\\.(schema|types|constants)\\.ts`],
  [`Hooks/index\\.ts`],
  [`Hooks/use${P}\\.tsx?`],
  [`Pages/index\\.ts`],
  [`Pages/${P}\\.page\\.tsx`],
].map(([re]) => new RegExp(`^${re}$`));

const SERVER_HINT = `Ubicaciones válidas en un dominio del server:
  Domain/[Entity].entity.ts · Domain/[Domain].repository.ts · Domain/[Domain].types.ts · Domain/[Domain].constants.ts
  Application/[domain].types.ts · Application/[Domain].service.ts · Application/UseCases/[Action][Entity].usecase.ts
  Infrastructure/Controllers/[Domain].controller.ts · Infrastructure/Database/[Entity].model.ts
  Infrastructure/Database/[Domain]Repository.implementation.ts · Infrastructure/Database/Relations.ts
  Infrastructure/Routes/[Domain].routes.ts · Infrastructure/Routes/Router.ts · [domain].di.ts
  Helpers puros: packages/server/src/Infrastructure/utils/. Ver .claude/rules/server.md.`;

const APP_HINT = `Ubicaciones válidas en un dominio del app:
  [Entity].entity.ts · [Domain].service.ts · [Domain].routes.ts · [Domain].constants.ts · [Domain].router.tsx · Menu[Domain].tsx
  Components/**/[Componente].tsx (+ *.schema.ts) · Hooks/use[Algo].ts · Pages/[Nombre].page.tsx
  Componentes compartidos: packages/app/src/Application/Components/. Ver .claude/rules/app.md.`;

const isSpec = (path) => /\.(spec|test)\.tsx?$/.test(path);
const isSource = (path) => /\.tsx?$/.test(path) && !path.endsWith('.d.ts');

/** Devuelve el problema del archivo o null si está bien ubicado. */
export const checkFile = (inputPath) => {
  const path = relative(ROOT, resolve(ROOT, inputPath)).replaceAll('\\', '/');
  if (!isSource(path)) return null;

  // Specs: en cualquier paquete, siempre dentro de una carpeta specs/.
  if (path.startsWith('packages/') && isSpec(path)) {
    return /\/specs\/[^/]+$/.test(path)
      ? null
      : `${path}: los tests van en una carpeta specs/ junto al archivo testeado.`;
  }
  if (path.includes('/specs/')) {
    return `${path}: en specs/ solo van archivos *.spec.ts(x) o *.test.ts(x).`;
  }

  const area = path.startsWith(SERVER_DOMAINS)
    ? { base: SERVER_DOMAINS, rules: SERVER_RULES, hint: SERVER_HINT }
    : path.startsWith(APP_DOMAINS)
      ? { base: APP_DOMAINS, rules: APP_RULES, hint: APP_HINT }
      : null;
  if (!area) return null;

  const inDomains = path.slice(area.base.length);
  if (area.base === APP_DOMAINS && inDomains === 'MenuAccess.tsx') return null;
  if (area.base === SERVER_DOMAINS && inDomains === 'register.ts') return null;

  const slash = inDomains.indexOf('/');
  if (slash === -1) return `${path}: fuera de un dominio.\n${area.hint}`;
  const domain = inDomains.slice(0, slash);
  if (!new RegExp(`^${P}$`).test(domain))
    return `${path}: la carpeta del dominio va en PascalCase (${domain}).`;

  const inDomain = inDomains.slice(slash + 1);
  return area.rules.some((re) => re.test(inDomain))
    ? null
    : `${path}: ubicación o nombre no válido.\n${area.hint}`;
};

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name.startsWith('.')) return [];
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [relative(ROOT, full)];
  });

const main = () => {
  const [command, ...files] = process.argv.slice(2);
  let targets;
  if (command === 'check') targets = files;
  else if (command === 'scan')
    targets = [
      ...walk(join(ROOT, SERVER_DOMAINS)),
      ...walk(join(ROOT, APP_DOMAINS)),
    ];
  else {
    console.log('Uso: node scripts/arch/audit.mjs check <archivos...> | scan');
    process.exit(command ? 1 : 0);
  }

  const problems = targets.map(checkFile).filter(Boolean);
  if (!problems.length) {
    if (command === 'scan')
      console.log(`Estructura OK (${targets.length} archivos).`);
    return;
  }
  // En scan, la ayuda se muestra una sola vez al final.
  const lines = problems.map((p) =>
    command === 'scan' ? p.split('\n')[0] : p,
  );
  console.error(lines.join('\n'));
  if (command === 'scan')
    console.error(`\n${problems.length} desvíos. Ver .claude/rules/.`);
  process.exit(1);
};

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main();

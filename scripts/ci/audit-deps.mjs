#!/usr/bin/env node
/**
 * Dependencias de producción: vulnerabilidades altas o críticas NUEVAS y licencias no permitidas.
 * Gestionado por ai-kit: no editar en el repo. Trae npm y pnpm; para otro gestor, crear
 * `scripts/ci/audit-adapter.mjs` en ai-kit/ci/<tipo>/ con la misma forma que `npm` y `pnpm`:
 *   export default {manifests: [...], advisories: dir => [{id, module, severity, title}], licenses: dir => ({licencia: [paquetes]})}
 * `severity` es low, moderate, high o critical; si la herramienta no la informa (pip-audit), poner high.
 * `licencia` es un id SPDX: traducir los nombres largos. `advisories` y `licenses` pueden ser asincrónicas.
 *
 *   node scripts/ci/audit-deps.mjs [--base <rama>] [--dir <paquete>] [--update-baseline]
 *
 * Lo que ya existía está en `.audit-baseline.json` (deuda conocida, propia de cada repo). Si el
 * cambio toca los archivos de dependencias, una vulnerabilidad fuera de esa lista hace fallar el paso;
 * si no los toca, solo avisa (un aviso publicado hoy no frena un PR que no tiene que ver).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { defaultBase } from './base.mjs';

const BLOCKING = new Set(['high', 'critical']);
const ALLOWED_LICENSES = new Set([
  'MIT',
  'MIT-0',
  'ISC',
  '0BSD',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'CC-BY-4.0',
  'Unlicense',
  'Zlib',
  'Python-2.0',
  'OFL-1.1',
  'MPL-2.0',
  'LGPL-3.0-or-later',
]);

/** `A OR B`: alcanza con una permitida. `A AND B`: hacen falta todas. */
export const isAllowedLicense = (expression) =>
  expression
    .replace(/[()]/g, '')
    .split(/\s+OR\s+/)
    .some((option) =>
      option.split(/\s+AND\s+/).every((id) => ALLOWED_LICENSES.has(id.trim())),
    );

/** Solo lo alto y crítico, ordenado. */
export const blockingAdvisories = (advisories) =>
  advisories
    .filter(({ severity }) => BLOCKING.has(severity))
    .sort((a, b) => `${a.module} ${a.id}`.localeCompare(`${b.module} ${b.id}`));

/** Corre un comando que devuelve JSON. Auditar sale con error si encuentra algo: importa que se lea. */
const runJson = (dir, command, ...args) => {
  const { stdout, stderr, error } = spawnSync(command, args, {
    cwd: dir,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  try {
    const parsed = JSON.parse(stdout);
    if (parsed.error)
      throw new Error(
        parsed.error.summary ?? parsed.error.message ?? parsed.error.code,
      );
    return parsed;
  } catch (cause) {
    throw new Error(
      `${command} ${args.join(' ')}: ${error?.message ?? (stderr?.trim() || cause.message)}`,
    );
  }
};

/** `pnpm audit --json`. */
export const fromPnpm = ({ advisories }) => {
  if (!advisories) throw new Error('pnpm audit no devolvió la lista de avisos');
  return Object.values(advisories).map(
    ({ github_advisory_id, id, module_name, severity, title }) => ({
      id: github_advisory_id || String(id),
      module: module_name,
      severity,
      title,
    }),
  );
};

/** `npm audit --json`: los avisos están en `via` (los strings son dependencias que los heredan). */
export const fromNpm = ({ vulnerabilities }) => {
  if (!vulnerabilities)
    throw new Error('npm audit no devolvió la lista de avisos');
  const found = Object.values(vulnerabilities).flatMap(({ via }) =>
    via
      .filter((item) => typeof item === 'object')
      .map(({ source, url, name, severity, title }) => ({
        id: url?.match(/GHSA-[\w-]+/)?.[0] ?? String(source),
        module: name,
        severity,
        title,
      })),
  );
  return [
    ...new Map(
      found.map((item) => [`${item.module} ${item.id}`, item]),
    ).values(),
  ];
};

/** Licencias de producción según package-lock.json (v2 o v3). */
export const npmLicenses = ({ packages = {} }) => {
  const result = {};
  for (const [path, { license, dev, link }] of Object.entries(packages)) {
    if (!path || dev || link) continue;
    (result[license ?? 'Unknown'] ??= []).push(
      path.replace(/^.*node_modules\//, ''),
    );
  }
  return result;
};

const ADAPTERS = {
  'pnpm-lock.yaml': {
    manifests: ['package.json', 'pnpm-lock.yaml'],
    advisories: (dir) =>
      fromPnpm(runJson(dir, 'pnpm', 'audit', '--prod', '--json')),
    licenses: (dir) =>
      Object.fromEntries(
        Object.entries(
          runJson(dir, 'pnpm', 'licenses', 'list', '--prod', '--json'),
        ).map(([id, list]) => [id, list.map(({ name }) => name)]),
      ),
  },
  'package-lock.json': {
    manifests: ['package.json', 'package-lock.json'],
    advisories: (dir) =>
      fromNpm(runJson(dir, 'npm', 'audit', '--omit=dev', '--json')),
    licenses: (dir) =>
      npmLicenses(
        JSON.parse(readFileSync(join(dir, 'package-lock.json'), 'utf8')),
      ),
  },
};

/** Todos los que aplican a la carpeta: un repo puede mezclar gestores. */
const loadAdapters = async (dir) => {
  const custom = join(
    dirname(fileURLToPath(import.meta.url)),
    'audit-adapter.mjs',
  );
  const all = Object.entries(ADAPTERS)
    .filter(([lock]) => existsSync(join(dir, lock)))
    .map(([, adapter]) => adapter);
  if (existsSync(custom)) {
    const { default: adapter } = await import(pathToFileURL(custom).href);
    if (adapter.manifests.some((file) => existsSync(join(dir, file))))
      all.push(adapter);
  }
  if (all.length === 0)
    throw new Error(
      `no hay adaptador para las dependencias de ${dir}: crear scripts/ci/audit-adapter.mjs`,
    );
  return all;
};

const mergeLicenses = (list) => {
  const result = {};
  for (const licenses of list)
    for (const [license, packages] of Object.entries(licenses))
      result[license] = [...(result[license] ?? []), ...packages];
  return result;
};

/** La lista conocida sale de la rama destino: un PR no puede ampliarla para aprobarse solo. */
const readBaseline = (file, base) => {
  const { status, stdout } = spawnSync('git', ['show', `${base}:./${file}`], {
    encoding: 'utf8',
  });
  if (status === 0) return JSON.parse(stdout);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
};

const touchesDependencies = (dir, base, manifests) => {
  const mergeBase = execFileSync('git', ['merge-base', base, 'HEAD'], {
    encoding: 'utf8',
  }).trim();
  const files = manifests.map((file) => join(dir, file));
  return (
    spawnSync('git', ['diff', '--quiet', mergeBase, '--', ...files]).status !==
    0
  );
};

const main = async () => {
  const args = process.argv.slice(2);
  const option = (name, fallback) =>
    args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
  const dir = option('--dir', '.');
  const baselineFile = join(dir, '.audit-baseline.json');
  const base = option('--base', undefined) ?? defaultBase();
  const adapters = await loadAdapters(dir);
  const found = blockingAdvisories(
    (
      await Promise.all(adapters.map(({ advisories }) => advisories(dir)))
    ).flat(),
  );

  if (args.includes('--update-baseline')) {
    writeFileSync(baselineFile, `${JSON.stringify(found, null, 2)}\n`);
    console.log(
      `Guardados ${found.length} avisos conocidos en ${baselineFile}`,
    );
    return;
  }

  const known = new Set(readBaseline(baselineFile, base).map(({ id }) => id));
  const fresh = found.filter(({ id }) => !known.has(id));
  const changed = touchesDependencies(
    dir,
    base,
    adapters.flatMap(({ manifests }) => manifests),
  );
  console.log(
    `Vulnerabilidades altas o críticas: ${found.length} (${fresh.length} nuevas). Deuda conocida: ${known.size}.`,
  );
  for (const { id, module, severity, title } of fresh)
    console.log(`  - [${severity}] ${module}: ${title} (${id})`);

  const licenses = mergeLicenses(
    await Promise.all(adapters.map((adapter) => adapter.licenses(dir))),
  );
  const forbidden = Object.entries(licenses).filter(
    ([license]) => !isAllowedLicense(license),
  );
  for (const [license, packages] of forbidden)
    console.log(`  - Licencia no permitida ${license}: ${packages.join(', ')}`);

  if (changed && (fresh.length > 0 || forbidden.length > 0)) {
    console.error(
      '\nEl cambio toca dependencias y deja problemas sin resolver: actualizar o reemplazar el paquete.',
    );
    process.exitCode = 1;
  } else if (fresh.length > 0)
    console.log(
      '\nAVISO: son anteriores a este cambio, que no toca dependencias. Resolver aparte.',
    );
  else if (forbidden.length === 0) console.log('Dependencias OK.');
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
) {
  main().catch((error) => {
    console.error(`No se pudo auditar: ${error.message}`);
    process.exitCode = 1;
  });
}

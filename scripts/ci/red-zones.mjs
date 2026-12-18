#!/usr/bin/env node
/**
 * Zonas rojas: detecta si un cambio toca autenticación, permisos, pagos, datos personales,
 * migraciones o infraestructura. Esos cambios necesitan la aprobación de una persona en el PR.
 * Gestionado por ai-kit: no editar en el repo.
 *
 *   node scripts/ci/red-zones.mjs [--base <rama>] [--head <commit>] [--json] [--require-approval]
 *
 * Sin --base compara contra la rama principal. Con --head mira ese commit y no el árbol de trabajo: para
 * medir un cambio ya fusionado, `--base <merge>^1 --head <merge>`.
 *
 * Sin --require-approval solo informa (sale con 0). Con --require-approval (CI de un PR):
 *   - sin zonas rojas: 0.
 *   - con zonas rojas: 0 solo si un responsable aprobó el PR después del último cambio de código.
 *     Si no se puede comprobar (sin token o fuera de GitHub), sale con 1.
 *
 * Cada zona se reconoce por palabras de la ruta (`useAuthStore` son "use", "auth" y "store"), por
 * patrones de ruta y por el contenido de las líneas agregadas o quitadas. Los tests y la documentación
 * no cuentan: de eso se ocupan los revisores.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { defaultBase } from './base.mjs';

const CONFIG_FILE = 'scripts/ci/red-zones.json';
const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

/** `[{path, lines}]` de un diff unificado; `lines` son las líneas agregadas o quitadas. */
export const parseDiff = (diff) => {
  const files = [];
  let inHunk = false;
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) {
      inHunk = false;
      files.push({ path: '', lines: [] });
    } else if (line.startsWith('@@')) inHunk = true;
    else if (inHunk && /^[+-]/.test(line))
      files.at(-1).lines.push(line.slice(1));
  }
  return files;
};

/** Ruta en minúsculas con las palabras separadas por guiones (`useAuthStore.ts` → `use-auth-store.ts`). */
export const kebabPath = (path) =>
  path
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();

/** Zonas tocadas con el motivo de cada archivo. `files`: `[{path, lines}]`. */
export const findRedZones = (
  allFiles,
  { zones, ignore = [], ignoreContentIn = [] },
) => {
  const ignored = ignore.map((pattern) => new RegExp(pattern));
  const files = allFiles.filter(
    ({ path }) => !ignored.some((rule) => rule.test(path)),
  );
  const skip = ignoreContentIn.map((pattern) => new RegExp(pattern));
  return zones
    .map(({ id, label, words = [], paths, content }) => {
      const wordRule =
        words.length > 0
          ? new RegExp(`(^|[^a-z0-9])(${words.join('|')})([^a-z0-9]|$)`)
          : null;
      const pathRules = paths.map((pattern) => new RegExp(pattern, 'i'));
      const contentRules = content.map((pattern) => new RegExp(pattern, 'i'));
      const hits = files.flatMap(({ path, lines }) => {
        if (
          wordRule?.test(kebabPath(path)) ||
          pathRules.some((rule) => rule.test(path))
        )
          return [{ path, reason: 'ubicación' }];
        if (skip.some((rule) => rule.test(path))) return [];
        const rule = contentRules.find((candidate) =>
          lines.some((line) => candidate.test(line)),
        );
        return rule ? [{ path, reason: `contenido: ${rule.source}` }] : [];
      });
      return { id, label, hits };
    })
    .filter(({ hits }) => hits.length > 0);
};

/** GitHub: la última revisión del responsable (sin contar comentarios) aprueba el último commit. */
export const githubApprovers = ({ head, reviews, approvers }) =>
  approvers.filter(({ id }) => {
    const last = reviews
      .filter(
        ({ state, user }) =>
          state !== 'COMMENTED' &&
          state !== 'PENDING' &&
          String(user?.id) === String(id),
      )
      .sort((a, b) => Date.parse(a.submitted_at) - Date.parse(b.submitted_at))
      .at(-1);
    return last?.state === 'APPROVED' && last.commit_id === head;
  });

const changedFiles = (base, head) => {
  const mergeBase = git('merge-base', base, head ?? 'HEAD').trim();
  const range = head ? [mergeBase, head] : [mergeBase];
  // Contra el árbol de trabajo: en CI es igual a HEAD y en local incluye lo no commiteado.
  const names = git('diff', '--name-only', '--no-renames', '-z', ...range)
    .split('\0')
    .filter(Boolean);
  const parsed = parseDiff(
    git(
      'diff',
      '--text',
      '--no-textconv',
      '--no-renames',
      '--no-ext-diff',
      '--no-color',
      '-U0',
      ...range,
    ),
  );
  if (parsed.length !== names.length)
    throw new Error('el diff no coincide con la lista de archivos');
  const untracked = head
    ? []
    : git('ls-files', '--others', '--exclude-standard', '-z')
        .split('\0')
        .filter(Boolean);
  return [
    // `git diff` recorre los archivos en el mismo orden en los dos formatos.
    ...names.map((path, index) => ({
      path,
      lines: parsed[index]?.lines ?? [],
    })),
    // Un enlace o un repo anidado cuenta por su ubicación: no tiene líneas para leer.
    ...untracked.map((path) => ({
      path,
      lines: lstatSync(path).isFile()
        ? readFileSync(path, 'utf8').split('\n')
        : [],
    })),
  ];
};

/** La config de la rama destino manda: un PR no puede achicar las zonas que lo controlan. */
const loadConfig = (base) => {
  try {
    return JSON.parse(git('show', `${base}:${CONFIG_FILE}`));
  } catch {
    console.error(
      `AVISO: ${base} no tiene ${CONFIG_FILE}; se usa la de este cambio. ¿Es la rama principal?`,
    );
    const local = join(
      dirname(fileURLToPath(import.meta.url)),
      'red-zones.json',
    );
    return JSON.parse(
      readFileSync(existsSync(CONFIG_FILE) ? CONFIG_FILE : local, 'utf8'),
    );
  }
};

/** GET con token; el token solo viaja a `origin`, aunque la paginación devuelva otra dirección. */
const apiClient = (origin, token) => async (url) => {
  if (new URL(url).origin !== origin)
    throw new Error('dirección inesperada de la API');
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'ai-kit' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok)
    throw new Error(
      `la API del repositorio respondió ${response.status} al leer el PR`,
    );
  return response.json();
};

/** Responsables que aprobaron el último commit del PR que está corriendo en GitHub Actions. */
const approvedBy = async (env, approvers) => {
  const number = env.GITHUB_REF?.match(/^refs\/pull\/(\d+)\//)?.[1];
  if (!number)
    throw new Error(
      '--require-approval solo funciona en el CI de un PR de GitHub',
    );
  if (!env.GITHUB_TOKEN)
    throw new Error(
      'falta la variable GITHUB_TOKEN para comprobar la aprobación',
    );
  const api = env.GITHUB_API_URL ?? 'https://api.github.com';
  const get = apiClient(new URL(api).origin, env.GITHUB_TOKEN);
  const url = `${api}/repos/${env.GITHUB_REPOSITORY}/pulls/${number}`;
  const pr = await get(url);
  const reviews = [];
  for (let page = 1, size = 100; size === 100; page += 1) {
    const batch = await get(`${url}/reviews?per_page=100&page=${page}`);
    reviews.push(...batch);
    size = batch.length;
  }
  return githubApprovers({ head: pr.head.sha, reviews, approvers });
};

const main = async () => {
  const args = process.argv.slice(2);
  const base = args.includes('--base')
    ? args[args.indexOf('--base') + 1]
    : defaultBase();
  process.chdir(git('rev-parse', '--show-toplevel').trim());
  const config = loadConfig(base);
  const zones = findRedZones(
    changedFiles(
      base,
      args.includes('--head') ? args[args.indexOf('--head') + 1] : undefined,
    ),
    config,
  );

  if (args.includes('--json'))
    console.log(JSON.stringify({ red: zones.length > 0, zones }, null, 2));
  else if (zones.length === 0) console.log('Sin zonas rojas.');
  else {
    console.log(
      'ZONA ROJA: este cambio necesita la aprobación de una persona.',
    );
    for (const { label, hits } of zones) {
      console.log(`\n  ${label} (${hits.length} archivo/s)`);
      for (const { path, reason } of hits.slice(0, 15))
        console.log(`    - ${path}  [${reason}]`);
      if (hits.length > 15) console.log(`    … y ${hits.length - 15} más`);
    }
  }
  if (!args.includes('--require-approval') || zones.length === 0) return;

  if (config.approvers.length === 0)
    throw new Error(
      'no hay responsables en scripts/ci/red-zones.json (approvers)',
    );
  const names = config.approvers.map(({ name }) => name).join(', ');
  const approved = await approvedBy(process.env, config.approvers);
  if (approved.length > 0) {
    console.log(
      `\nAprobado por ${approved.map(({ name }) => name).join(', ')}.`,
    );
    return;
  }
  console.error(
    `\nFalta la aprobación de ${names} sobre el último commit. Cuando apruebe el PR, volver a correr este paso.`,
  );
  process.exitCode = 1;
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
) {
  main().catch((error) => {
    console.error(`No se pudo evaluar las zonas rojas: ${error.message}`);
    process.exitCode = 1;
  });
}

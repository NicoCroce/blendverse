#!/usr/bin/env node
// Trae la rama base `macrosistemas` de blendverse a un producto.
//
// Crea una rama de trabajo desde `origin/main`, mergea la base y deja el
// resultado listo para revisar y abrir un PR. Nunca toca `main` ni hace push.
//
//   pnpm update-framework              mergea la base en una rama nueva
//   pnpm update-framework --dry-run    solo informa si hay novedades y conflictos
//
// Opciones: --main <rama> (default main), --branch <rama> (default
// macrosistemas), --remote <remoto> (default blendverse), --no-fetch.

import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const REMOTE = option('--remote', 'blendverse');
const BASE_BRANCH = option('--branch', 'macrosistemas');
const MAIN_BRANCH = option('--main', 'main');
const DRY_RUN = flag('--dry-run');
const FETCH = !flag('--no-fetch');

const BASE_REF = `${REMOTE}/${BASE_BRANCH}`;
const MAIN_REF = `origin/${MAIN_BRANCH}`;

/** Corre git y devuelve su salida. Con `allowFail` no lanza si git falla. */
const git = (gitArgs, { allowFail = false } = {}) => {
  try {
    const stdout = execFileSync('git', gitArgs, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, out: stdout.trim() };
  } catch (error) {
    if (!allowFail) throw error;
    return {
      ok: false,
      out: `${error.stdout ?? ''}${error.stderr ?? ''}`.trim(),
    };
  }
};

const fail = (message) => {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
};

const refExists = (ref) =>
  git(['rev-parse', '--verify', '--quiet', ref], { allowFail: true }).ok;

const today = () => {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// ── Controles previos ─────────────────────────────────────────────────────

const remotes = git(['remote']).out.split('\n');
if (!remotes.includes(REMOTE)) {
  fail(
    `No existe el remoto "${REMOTE}".\n` +
      '  En un producto, agregalo una vez:\n' +
      `    git remote add ${REMOTE} <url del repo blendverse>\n` +
      '  En el repo blendverse este comando no aplica: es para los productos.',
  );
}

if (FETCH) {
  console.log(`Buscando novedades en origin y ${REMOTE}...`);
  git(['fetch', 'origin']);
  git(['fetch', REMOTE]);
}

for (const ref of [MAIN_REF, BASE_REF]) {
  if (!refExists(ref)) fail(`No existe la rama ${ref}.`);
}

const pending = Number(
  git(['rev-list', '--count', `${MAIN_REF}..${BASE_REF}`]).out,
);
if (pending === 0) {
  console.log(
    `\n✔ ${MAIN_REF} ya tiene todo lo de ${BASE_REF}. No hay nada para traer.\n`,
  );
  process.exit(0);
}

console.log(`\n${pending} commit(s) de ${BASE_REF} para traer:`);
console.log(
  git([
    'log',
    '--oneline',
    '--no-decorate',
    `${MAIN_REF}..${BASE_REF}`,
  ]).out.replace(/^/gm, '  '),
);

// ── Simulación (no toca el repo) ──────────────────────────────────────────

const simulation = git(
  [
    'merge-tree',
    '--write-tree',
    '--name-only',
    '--no-messages',
    MAIN_REF,
    BASE_REF,
  ],
  { allowFail: true },
);
const conflicts = simulation.ok
  ? []
  : simulation.out.split('\n').slice(1).filter(Boolean);

if (DRY_RUN) {
  if (conflicts.length === 0) {
    console.log('\n✔ El merge entra sin conflictos.\n');
  } else {
    console.log(`\n⚠ El merge da ${conflicts.length} archivo(s) en conflicto:`);
    console.log(conflicts.map((file) => `  ${file}`).join('\n'));
    console.log('');
  }
  process.exit(0);
}

// ── Merge en una rama de trabajo ──────────────────────────────────────────

if (git(['status', '--porcelain', '--untracked-files=no']).out) {
  fail(
    'Hay cambios sin commitear. Commitealos o guardalos con git stash antes de actualizar.',
  );
}

const baseSha = git(['rev-parse', '--short', BASE_REF]).out;
const candidates = [
  `chore/update-framework-${today()}`,
  `chore/update-framework-${today()}-${baseSha}`,
];
const workBranch = candidates.find(
  (name) =>
    !refExists(`refs/heads/${name}`) &&
    !refExists(`refs/remotes/origin/${name}`),
);
if (!workBranch) {
  fail(
    `Ya existen las ramas ${candidates.join(' y ')}. Borralas o mergealas antes de volver a correr.`,
  );
}

git(['switch', '-c', workBranch, '--no-track', MAIN_REF]);
console.log(`\nRama de trabajo: ${workBranch} (desde ${MAIN_REF})`);

const merge = git(['merge', '--no-ff', '--no-edit', BASE_REF], {
  allowFail: true,
});

const NEXT_STEPS = `
Pasos siguientes:
  1. pnpm install
  2. pnpm --filter server exec tsc -b && pnpm --filter app tsc
  3. pnpm lint && pnpm arch
  4. pnpm --filter server test && pnpm --filter app test
  5. git push -u origin ${workBranch}
  6. Abrir el PR contra ${MAIN_BRANCH} y mergearlo con MERGE COMMIT, nunca con squash:
     con squash se pierde la historia común y el próximo update repite los conflictos.
`;

if (merge.ok) {
  console.log(`\n✔ Merge de ${BASE_REF} sin conflictos.`);
  console.log(NEXT_STEPS);
  process.exit(0);
}

const unresolved = git(['diff', '--name-only', '--diff-filter=U'])
  .out.split('\n')
  .filter(Boolean);
if (unresolved.length === 0) {
  git(['switch', '-'], { allowFail: true });
  git(['branch', '-D', workBranch], { allowFail: true });
  fail(`El merge falló sin conflictos de archivos:\n${merge.out}`);
}

console.error(
  `\n⚠ El merge quedó en curso con ${unresolved.length} archivo(s) en conflicto:`,
);
console.error(unresolved.map((file) => `  ${file}`).join('\n'));
console.error(`
Cómo seguir:
  - Resolvé cada archivo. De la base va la estructura y lo global; del producto,
    el comportamiento. Si las dos ramas tienen la misma pieza con código
    distinto, queda la del producto (ver .claude/Knowledge/).
  - git add <archivos> y después git commit para cerrar el merge.
  - Para cancelar: git merge --abort && git switch - && git branch -D ${workBranch}
${NEXT_STEPS}`);
process.exit(1);

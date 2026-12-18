/** Rama contra la que se compara cuando no se pasa `--base`. Gestionado por ai-kit: no editar en el repo. */
import { spawnSync } from 'node:child_process';

const run = (...args) => {
  const { status, stdout } = spawnSync('git', args, { encoding: 'utf8' });
  return status === 0 ? stdout.trim() : '';
};

/**
 * La principal del remoto; si no hay remoto, la local. `origin/macrosistemas` va primero: es la de
 * blendverse, donde `main` quedó atrás. Los productos no tienen esa rama en su origin.
 */
export const defaultBase = () => {
  const found =
    run(
      'rev-parse',
      '--abbrev-ref',
      '--verify',
      '--quiet',
      'origin/macrosistemas',
    ) ||
    run('symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD') ||
    ['origin/main', 'origin/master', 'main', 'master'].find((ref) =>
      run('rev-parse', '--verify', '--quiet', ref),
    );
  if (!found)
    throw new Error('no encuentro la rama principal: pasar --base <rama>');
  return found;
};

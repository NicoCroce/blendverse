#!/usr/bin/env node
// Hook PostToolUse (Edit|Write|MultiEdit): después de cada edición de código
// en packages/*/src verifica la ubicación del archivo (scripts/arch/audit.mjs)
// y corre ESLint sobre él (reglas del proyecto, barrels y tamaño máximo).
// Si algo falla, sale con código 2: Claude recibe el error y debe corregirlo.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

const readInput = () => {
  try {
    return JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return {};
  }
};

const main = async () => {
  const filePath = readInput()?.tool_input?.file_path;
  if (!filePath) return;

  const rel = relative(ROOT, resolve(ROOT, filePath)).replaceAll('\\', '/');
  if (!/^packages\/(server|app)\/src\/.+\.tsx?$/.test(rel)) return;
  if (!existsSync(join(ROOT, rel))) return;

  const problems = [];

  const { checkFile } = await import(
    pathToFileURL(join(ROOT, 'scripts/arch/audit.mjs')).href
  );
  const structure = checkFile(rel);
  if (structure) problems.push(`Estructura:\n${structure}`);

  const eslint = join(ROOT, 'node_modules/.bin/eslint');
  if (existsSync(eslint)) {
    try {
      execFileSync(eslint, ['--no-warn-ignored', '--format', 'stylish', rel], {
        cwd: ROOT,
        stdio: 'pipe',
        encoding: 'utf8',
      });
    } catch (error) {
      const output = `${error.stdout ?? ''}${error.stderr ?? ''}`
        .split('\n')
        .filter((line) => line.trim() && !line.includes('React version'))
        .join('\n');
      if (output) problems.push(`ESLint:\n${output}`);
    }
  }

  if (problems.length) {
    console.error(
      `${rel} no cumple las reglas del proyecto. Corregilo antes de seguir:\n\n${problems.join('\n\n')}`,
    );
    process.exit(2);
  }
};

main().catch(() => process.exit(0));

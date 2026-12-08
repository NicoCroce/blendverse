import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';

const ignores = {
  ignores: [
    'coverage/**',
    'public/**',
    'dist/**',
    'pnpm-lock.yaml/**',
    'pnpm-workspace.yaml/**',
  ],
};

const customRules = {
  rules: {
    'prettier/prettier': 0,
    '@typescript-eslint/no-unused-vars': [
      'error',
      {
        args: 'all',
        argsIgnorePattern: '^_',
        caughtErrors: 'all',
        caughtErrorsIgnorePattern: '^_',
        destructuredArrayIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        ignoreRestSiblings: true,
      },
    ],
  },
};

const domainBarrelScopeRule = {
  files: ['packages/server/src/domains/*/index.ts'],
  // Companies y Profiles son módulos de persistencia (solo modelos Sequelize y
  // relaciones, sin Controllers ni Routes). Userprofiles no tiene rutas propias
  // (dominio de asociación). Ninguno de los tres tiene Controllers, así que no
  // reintroducen el ciclo con @server/Infrastructure.
  ignores: [
    'packages/server/src/domains/Companies/index.ts',
    'packages/server/src/domains/Profiles/index.ts',
    'packages/server/src/domains/Userprofiles/index.ts',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: './Infrastructure',
            message:
              "El index.ts público de un dominio solo puede re-exportar './Infrastructure/Routes'. Re-exportar './Infrastructure' completo expone Controllers/Database a otros dominios y recrea el ciclo con @server/Infrastructure.",
          },
        ],
      },
    ],
  },
};

/**
 * Tamaño máximo por tipo de archivo (líneas de código, sin contar líneas
 * vacías ni comentarios). Es la fuente de verdad de las tablas de tamaños de
 * .claude/rules/{server,app}.md: si se cambia acá, actualizar allá.
 * Los specs no tienen límite. Las configs más específicas van al final y
 * pisan a las generales.
 */
const SIZE_LIMITS = [
  // Default por paquete.
  ['packages/{server,app}/src/**/*.{ts,tsx}', 200],
  // Server.
  ['packages/server/src/**/*.usecase.ts', 80],
  ['packages/server/src/**/*.entity.ts', 100],
  ['packages/server/src/**/*.types.ts', 120],
  ['packages/server/src/**/*.{controller,model}.ts', 150],
  ['packages/server/src/**/*.service.ts', 200],
  ['packages/server/src/**/*Repository.implementation.ts', 300],
  // App.
  ['packages/app/src/**/*.page.tsx', 80],
  ['packages/app/src/**/Hooks/use*.{ts,tsx}', 100],
  ['packages/app/src/**/Components/**/*.tsx', 150],
  ['packages/app/src/Domains/*/*.{entity,service,routes}.ts', 60],
];

const sizeRules = SIZE_LIMITS.map(([pattern, max]) => ({
  files: [pattern],
  ignores: ['**/specs/**', '**/*.{spec,test}.{ts,tsx}'],
  rules: {
    'max-lines': ['error', { max, skipBlankLines: true, skipComments: true }],
  },
}));

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ignores,
  eslintPluginPrettierRecommended,
  customRules,
  domainBarrelScopeRule,
  ...sizeRules,
);

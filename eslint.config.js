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

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ignores,
  eslintPluginPrettierRecommended,
  customRules,
  domainBarrelScopeRule,
);

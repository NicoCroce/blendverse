import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

// Config independiente de vite.config.ts — evita conflictos con VitePWA en el entorno de test.
// JSX se transforma via esbuild usando "jsx": "react-jsx" del tsconfig (no necesita el plugin de React).
export default defineConfig({
  define: {
    // replica vite.config.ts, lo usa el persister de React Query
    __APP_VERSION__: JSON.stringify('test'),
  },
  resolve: {
    alias: [
      { find: '@app', replacement: resolve(__dirname, 'src') },
      { find: '@test', replacement: resolve(__dirname, 'test') },
      { find: '@server', replacement: resolve(__dirname, '../server/src') },
      { find: '@', replacement: resolve(__dirname, './src') },
    ],
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    server: {
      deps: {
        // El Design System se publica como módulos ES sin empaquetar (imports sin
        // extensión y CSS): Vitest tiene que transformarlo, no cargarlo con Node.
        inline: [/@blendverse[\\/+]web|@macrosistemassa[\\/+]blendverse-web/],
      },
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      include: ['src/Domains/**/*.{ts,tsx}'],
      exclude: [
        'src/Domains/**/*.{routes,router}.tsx',
        'src/Domains/**/Pages/**',
        'src/Domains/**/index.ts',
      ],
    },
  },
});

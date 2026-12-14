import { fileURLToPath, URL } from 'node:url';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { mockSvws } from './dev/mock-svws/mock-svws.plugin';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
  repository: { url: string };
};

// Relative Basis: Web-App unter Unterpfad und Electron per file://. Fester Dev-Port für `electron/main.cjs`.
export default defineConfig(({ mode }) => ({
  base: './',
  // Das Mock-SVWS gibt es nur im Modus `mock` (`npm run dev:mock`), nie im Build.
  plugins: mode === 'mock' ? [vue(), mockSvws()] : [vue()],
  define: {
    __APP_REPOSITORY__: JSON.stringify(pkg.repository.url.replace(/\.git$/, '')),
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    // Keine Source-Maps im Auslieferungsstand: Sie blähen Web-App-ZIP und App-Paket auf.
    sourcemap: false,
  },
  test: {
    environment: 'jsdom',
    globals: false,
    include: ['src/**/*.spec.ts', 'scripts/**/*.spec.mjs', 'dev/**/*.spec.ts', 'electron/**/*.spec.mjs'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.service.ts'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
}));

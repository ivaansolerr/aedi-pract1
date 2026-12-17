import legacy from '@vitejs/plugin-legacy';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Ionic components that are ONLY custom elements (no Vue wrapper)
const ionCustomElements = new Set(['ion-buttons']);

// https://vitejs.dev/config/
export default defineConfig({
  cacheDir: process.env.IONIC_VITE_CACHE_DIR,
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => ionCustomElements.has(tag),
        },
      },
    }),
    legacy(),
  ],
  server: {
    port: 8100,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/unit/setup.ts'],
    // Playwright suites use their own configurations.
    include: ['tests/unit/**/*.spec.{js,ts}'],
  },
});

import legacy from '@vitejs/plugin-legacy';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// Ionic components that are ONLY custom elements (no Vue wrapper)
const ionCustomElements = new Set(['ion-buttons']);

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const isAndroid = mode === 'android';
  if (command === 'build' && (isAndroid || mode === 'production')) {
    const apiBase = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_BASE_URL ?? '';
    const apiURL = URL.canParse(apiBase) ? new URL(apiBase) : null;
    const emulatorHttp = isAndroid && apiURL?.protocol === 'http:' && apiURL.hostname === '10.0.2.2';
    if (
      !apiURL ||
      (apiURL.protocol !== 'https:' && !emulatorHttp) ||
      /^(localhost|.*\.localhost|127\..*|0\.0\.0\.0|\[::1\])$/i.test(apiURL.hostname) ||
      apiURL.pathname.replace(/\/$/, '') !== '/api' ||
      apiURL.username ||
      apiURL.password ||
      apiURL.search ||
      apiURL.hash
    ) {
      throw new Error(
        isAndroid
          ? 'Configura VITE_API_BASE_URL con la API HTTPS o con http://10.0.2.2:4000/api para Android.'
          : 'Configura VITE_API_BASE_URL con una URL HTTPS pública que termine en /api.',
      );
    }
  }

  return {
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
      VitePWA({
        disable: isAndroid,
        registerType: 'prompt',
        injectRegister: false,
        manifest: {
          id: '/',
          name: 'Debates de Ficción',
          short_name: 'Debates',
          description: 'Consulta obras de ficción y participa en sus debates.',
          lang: 'es',
          theme_color: '#3b49df',
          background_color: '#ffffff',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          icons: [
            { src: '/icons/debates-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/debates-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/debates-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        includeAssets: ['icons/apple-touch.png', 'icons/debates.svg'],
        workbox: {
          clientsClaim: true,
          globPatterns: ['**/*.{html,js,css,woff,woff2,svg,png}'],
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [/^\/(?:api|health)(?:\/|\?|$)/, /\.[^/]+(?:\?.*)?$/],
          cleanupOutdatedCaches: true,
          runtimeCaching: [],
        },
      }),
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
  };
});

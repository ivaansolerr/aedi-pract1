import { defineConfig, devices } from '@playwright/test';

import { apiURL, pwaURL } from './tests/pwa/environment';

export default defineConfig({
  testDir: './tests/pwa',
  outputDir: './test-results-pwa',
  workers: 1,
  use: { ...devices['Pixel 7'], baseURL: pwaURL, trace: 'retain-on-failure' },
  webServer: [
    {
      command: "node -e \"require('./src/app').listen(4403, '127.0.0.1')\"",
      cwd: '../backend',
      env: { NODE_ENV: 'test', DATABASE_URL: '', JWT_SECRET: 'ionic-pwa-local-test-only' },
      url: new URL('/health', apiURL).href,
    },
    {
      command: 'node tests/pwa/serve-builds.mjs',
      env: { PWA_URL: pwaURL, PWA_TEST_API_URL: apiURL, VITE_PUBLIC_APP_ORIGIN: '' },
      url: pwaURL,
      timeout: 180_000,
    },
  ],
});

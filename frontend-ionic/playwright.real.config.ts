import { defineConfig, devices } from '@playwright/test';

import {
  apiURL,
  backendPort,
  backendURL,
  ionicPort,
  ionicURL,
  testJwtSecret,
  vuePort,
  vueURL,
} from './tests/e2e-real/environment';

export default defineConfig({
  testDir: './tests/e2e-real',
  outputDir: './test-results-real',
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: { trace: 'retain-on-failure' },
  projects: [
    {
      name: 'Ionic contra Express',
      testMatch: ['**/ionic.spec.ts', '**/debates.spec.ts'],
      use: { ...devices['Pixel 7'], baseURL: ionicURL },
    },
    {
      name: 'Vue contra Express',
      testMatch: '**/vue.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: vueURL },
    },
  ],
  webServer: [
    {
      command: "node -e \"const app = require('./src/app'); app.listen(process.env.PORT, '127.0.0.1');\"",
      cwd: '../backend',
      env: { PORT: String(backendPort), NODE_ENV: 'test', DATABASE_URL: '', JWT_SECRET: testJwtSecret },
      url: `${backendURL}/health`,
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${ionicPort} --strictPort`,
      env: { VITE_API_BASE_URL: apiURL, IONIC_VITE_CACHE_DIR: 'node_modules/.vite-e2e-real' },
      url: ionicURL,
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${vuePort} --strictPort`,
      cwd: '../frontend-vue',
      env: { VITE_API_BASE_URL: apiURL },
      url: vueURL,
    },
  ],
});

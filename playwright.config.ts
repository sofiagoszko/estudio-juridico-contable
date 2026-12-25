import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:5174';
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  // Los tests comparten el mismo KV: en paralelo, dos guardados de una sección darían conflicto.
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    locale: 'es-AR',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'escritorio',
      testIgnore: 'mobile-*.spec.ts',
      use: devices['Desktop Chrome'],
    },
    {
      name: 'movil',
      testMatch: 'mobile-*.spec.ts',
      use: devices['Pixel 7'],
    },
  ],
  webServer: {
    command: 'npx vite --config e2e/vite.config.ts',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

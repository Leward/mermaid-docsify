import { defineConfig } from '@playwright/test';

// Opt-in e2e smoke test: `npm run test:e2e` (installs browser via
// `npx playwright install chromium` on first run). Not part of `npm test`.
export default defineConfig({
  testDir: 'test/e2e',
  testMatch: '*.spec.mjs',
  timeout: 60_000,
  use: { baseURL: 'http://localhost:3000', colorScheme: 'light' },
  webServer: {
    command: 'node test/e2e/serve.mjs',
    url: 'http://localhost:3000',
    timeout: 120_000,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});

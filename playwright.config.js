import { defineConfig, devices } from '@playwright/test'

// Runs against the production build and server, so the real security headers (CSP) apply.
// Browsers: `npx playwright install chromium`, or reuse an installed browser with
// PW_CHANNEL=msedge (or chrome).
const PORT = 4319
const HUB_PORT = 4320
const MESSAGES_PORT = 4321

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PW_CHANNEL || undefined,
    locale: 'fr-MA',
    serviceWorkers: 'allow',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: process.env.PW_CHANNEL || undefined } },
  ],
  webServer: [
    {
      command: 'npm run build && node server/index.js',
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 120_000,
      // Synthetic environment: no admin key, testimonies closed, no AI provider, messaging closed.
      env: { PORT: String(PORT), ADMIN_TOKEN: '', STORIES_OPEN: '0', AI_API_KEY: '', MESSAGES_KEY: '', DATA_FILE: 'e2e/.tmp-stories.json' },
    },
    {
      // Second server for e2e/stories.spec.js: sharing open, synthetic admin key, empty data folder.
      command: `node -e "require('fs').rmSync('e2e/.tmp-hub',{recursive:true,force:true})" && node server/index.js`,
      url: `http://localhost:${HUB_PORT}/index.html`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { PORT: String(HUB_PORT), ADMIN_TOKEN: 'synthetic-e2e-admin-key', STORIES_OPEN: '1', AI_API_KEY: '', MESSAGES_KEY: '', DATA_FILE: 'e2e/.tmp-hub/stories.json' },
    },
    {
      // Third server for e2e/messages.spec.js: messaging open, synthetic keys, empty data folder,
      // and its own rate limits (sign-ups are limited per visitor).
      command: `node -e "require('fs').rmSync('e2e/.tmp-messages',{recursive:true,force:true})" && node server/index.js`,
      url: `http://localhost:${MESSAGES_PORT}/index.html`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { PORT: String(MESSAGES_PORT), ADMIN_TOKEN: 'synthetic-e2e-admin-key', STORIES_OPEN: '0', AI_API_KEY: '', MESSAGES_KEY: 'e2e0'.repeat(16), DATA_FILE: 'e2e/.tmp-messages/stories.json' },
    },
  ],
})

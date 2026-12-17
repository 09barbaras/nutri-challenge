import { defineConfig, devices } from '@playwright/test'

// End-to-end tests against the running stack (`docker compose up --build`
// from the repo root): the app on :5173, the API on :3000. Chromium only.
// One worker: both flows share one database, reset once per run.
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.js',
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})

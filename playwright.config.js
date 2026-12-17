import { defineConfig } from '@playwright/test'

// Smoke tests for the suggested demo path. They run against the built app (`yarn build` first).
export default defineConfig({
  testDir: 'e2e',
  timeout: 60000,
  use: { baseURL: 'http://localhost:4173', locale: 'en-US' },
  webServer: { command: 'yarn preview --port 4173', url: 'http://localhost:4173', reuseExistingServer: true, timeout: 30000 }
})

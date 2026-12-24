import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL: 'http://localhost:5173',
  },
  webServer: [
    {
      command:
        "rm -f /tmp/pennywise-e2e.db /tmp/pennywise-e2e.db-shm /tmp/pennywise-e2e.db-wal && ConnectionStrings__Default='Data Source=/tmp/pennywise-e2e.db' dotnet run --project ../backend/Pennywise.Api --no-build --urls http://localhost:5080",
      url: 'http://localhost:5080/api/health',
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: 'pnpm dev -- --port 5173 --strictPort',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
})

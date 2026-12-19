import { defineConfig, devices } from '@playwright/test';

const TEST_PORT = Number(process.env.E2E_PORT || 3005);
const API_PORT = Number(process.env.E2E_API_PORT || 8000);
const MOCK_SUPABASE_PORT = Number(process.env.MOCK_SUPABASE_PORT || 54321);
const BASE_URL = `http://localhost:${TEST_PORT}`;

export default defineConfig({
  testDir: './apps/web/tests/e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: `node scripts/test-mock-supabase.mjs`,
      url: `http://127.0.0.1:${MOCK_SUPABASE_PORT}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: {
        MOCK_SUPABASE_PORT: String(MOCK_SUPABASE_PORT),
      },
    },
    {
      command: `python -m uvicorn app.main:app --app-dir apps/api --host 127.0.0.1 --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: {
        ENVIRONMENT: 'test',
        AI_PROVIDER_MODE: 'mock',
        BRABBLE_API_KEY: '',
        OPEN_HACKATHONS_FEED_URL: '',
      },
    },
    {
      command: `npx next dev --turbo --port ${TEST_PORT}`,
      cwd: './apps/web',
      url: `${BASE_URL}/en`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: {
        NEXT_PUBLIC_APP_URL: BASE_URL,
        NEXT_PUBLIC_API_URL: `http://127.0.0.1:${API_PORT}`,
        L2H_API_URL: `http://127.0.0.1:${API_PORT}`,
        NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${MOCK_SUPABASE_PORT}`,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test-anon-key-only',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test-anon-key-only',
      },
    },
  ],
});

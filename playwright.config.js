import { defineConfig, devices } from '@playwright/test';

const mockedProjects = [
  {
    name: 'mocked-chromium',
    use: { ...devices['Desktop Chrome'] },
    grepInvert: /@live/,
    metadata: { backend: 'mocked' },
  },
  {
    name: 'mocked-firefox',
    use: { ...devices['Desktop Firefox'] },
    grepInvert: /@live/,
    metadata: { backend: 'mocked' },
  },
  {
    name: 'mocked-webkit',
    use: { ...devices['Desktop Safari'] },
    grepInvert: /@live/,
    metadata: { backend: 'mocked' },
  },
];

const liveProjects = [
  {
    name: 'live-chromium',
    use: { ...devices['Desktop Chrome'] },
    grep: /@live/,
    metadata: { backend: 'live' },
  },
];

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html']],
  globalSetup: './tests/auth.setup.js',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173',
    storageState: 'storageState.json',
    testIdAttribute: 'data-testid',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  expect: {
    timeout: 10_000,
  },

  projects: [...mockedProjects, ...liveProjects],

  webServer: {
    command: 'npm run dev',
    url: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});

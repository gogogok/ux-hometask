import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: process.env.STATIC_PREVIEW ? 'http://127.0.0.1:3000/ux-hometask/' : 'http://127.0.0.1:3000/', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: process.env.STATIC_PREVIEW ? 'python3 -m http.server 3000 --bind 127.0.0.1 --directory dist/client' : 'npm run dev -- --host 127.0.0.1 --port 3000',
    url: process.env.STATIC_PREVIEW ? 'http://127.0.0.1:3000/ux-hometask/' : 'http://127.0.0.1:3000/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});

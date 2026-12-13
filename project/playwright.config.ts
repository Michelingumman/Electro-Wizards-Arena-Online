import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const baseURL = 'http://127.0.0.1:5173';
const installedChrome = existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe');

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 8000 },
  use: {
    baseURL, channel: installedChrome ? 'chrome' : undefined,
    viewport: { width: 390, height: 844 },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --mode arena --host 127.0.0.1 --port 5173 --strictPort',
    url: baseURL,
    reuseExistingServer: true,
  },
});

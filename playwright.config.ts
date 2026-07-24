import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { NATIVE_CACHE_DIR } from './e2e/lib/paths.js';

dotenv.config({ path: path.resolve('e2e/.env.e2e') });

const baseURL = process.env.SENTINEL_BASE_URL || 'https://sentinel.openassets.to';
const authFile = path.resolve('e2e/.auth/google-storage-state.json');
const hasAuth = fs.existsSync(authFile);

export default defineConfig({
  testDir: './e2e',
  outputDir: path.join(NATIVE_CACHE_DIR, 'test-results'),
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: path.join(NATIVE_CACHE_DIR, 'playwright-report'), open: 'never' }]],
  use: {
    baseURL,
    ...devices['Desktop Chrome'],
    actionTimeout: 20_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'public-smoke',
      testMatch: /public\/.*\.spec\.ts/,
      use: { video: 'off' }
    },
    {
      name: 'authenticated',
      testMatch: /authenticated\/.*\.spec\.ts/,
      use: { storageState: hasAuth ? authFile : undefined, video: 'retain-on-failure' }
    },
    {
      name: 'recorded-demo',
      testMatch: /demo\/.*\.spec\.ts/,
      use: {
        storageState: hasAuth ? authFile : undefined,
        video: { mode: 'on', size: { width: 1440, height: 900 } },
        viewport: { width: 1440, height: 900 }
      }
    }
  ]
});

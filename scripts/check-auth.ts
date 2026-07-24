import { chromium } from '@playwright/test';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

dotenv.config({ path: path.resolve('e2e/.env.e2e') });
const baseURL = process.env.SENTINEL_BASE_URL || 'https://sentinel.openassets.to';
const stateFile = path.resolve('e2e/.auth/google-storage-state.json');
if (!fs.existsSync(stateFile)) {
  console.error('No captured Google session. Run: npm run auth:google');
  process.exit(2);
}
const browser = await chromium.launch();
const context = await browser.newContext({ storageState: stateFile });
const response = await context.request.get(`${baseURL}/api/auth/config`);
const config = response.ok() ? await response.json() : {};
await browser.close();
if (!config.me) {
  console.error('Google session is expired. Run: npm run auth:google');
  process.exit(2);
}
console.log(`Authenticated Sentinel session is ready for ${config.me}.`);

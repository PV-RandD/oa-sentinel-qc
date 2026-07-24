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

type Module = { id: number; code: string; title: string; status: string };

const browser = await chromium.launch();
const context = await browser.newContext({ storageState: stateFile });

// Fixture courses created by the quiz-lifecycle demo (code prefix QC-QUIZ-)
// accumulate real assignment/completion history each run, so the server
// rejects hard delete once dependents exist — archive is the correct,
// data-preserving cleanup, not a workaround.
const modules: Module[] = await (await context.request.get(new URL('/api/admin/modules', baseURL).toString())).json();
const fixtures = modules.filter((m) => m.code?.startsWith('QC-QUIZ-') && m.status !== 'archived');

if (!fixtures.length) {
  console.log('No active QC-QUIZ- fixture courses to archive.');
} else {
  for (const mod of fixtures) {
    const res = await context.request.post(new URL(`/api/admin/modules/${mod.id}/archive`, baseURL).toString(), { data: {} });
    console.log(res.ok() ? `Archived: ${mod.code} — ${mod.title}` : `FAILED (${res.status()}): ${mod.code} — ${mod.title}`);
  }
}

await browser.close();

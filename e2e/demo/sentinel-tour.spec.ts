import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { ADMIN_TABS, assertAuthenticated, openAdminTab, waitForSentinel } from '../lib/sentinel.js';

const hasAuth = fs.existsSync(path.resolve('e2e/.auth/google-storage-state.json'));
const pause = Number(process.env.DEMO_STEP_PAUSE_MS || 1400);

test('record the complete Sentinel QC tour', async ({ page }, testInfo) => {
  test.skip(!hasAuth, 'Run npm run auth:google before recording the demo.');
  await assertAuthenticated(page);

  await test.step('Learner experience', async () => {
    await page.goto('/learn');
    await waitForSentinel(page);
    await expect(page.getByText('My Training', { exact: true }).first()).toBeVisible();
    await page.waitForTimeout(pause * 2);
    for (const tab of ['recognition', 'activity'] as const) {
      const button = page.locator(`[data-ltab="${tab}"]`);
      if (await button.isVisible().catch(() => false)) {
        await button.click();
        await expect(page.locator('#view')).not.toBeEmpty();
        await page.waitForTimeout(pause);
      }
    }
  });

  await test.step('Admin P0-P5 experience', async () => {
    await page.goto('/admin');
    await waitForSentinel(page);
    test.skip(await page.locator('[data-tab="dashboard"]').count() === 0,
      'A program_lead, liaison, or exec_sponsor Google account is required for the full video.');
    for (const tab of ADMIN_TABS) {
      await openAdminTab(page, tab);
      await page.waitForTimeout(pause);
    }
  });

  const video = page.video();
  if (video) {
    const out = testInfo.outputPath('sentinel-complete-qc.webm');
    await page.context().close();
    await video.saveAs(out);
    testInfo.attachments.push({ name: 'Sentinel complete QC video', path: out, contentType: 'video/webm' });
  }
});

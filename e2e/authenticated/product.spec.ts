import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { ADMIN_TABS, assertAuthenticated, openAdminTab, waitForSentinel } from '../lib/sentinel.js';

const hasAuth = fs.existsSync(path.resolve('e2e/.auth/google-storage-state.json'));

test.beforeEach(() => {
  test.skip(!hasAuth, 'Run npm run auth:google to capture the operator Google session.');
});

test('authenticated identity can load the learner portal', async ({ page }) => {
  await assertAuthenticated(page);
  await page.goto('/learn');
  await waitForSentinel(page);
  await expect(page.getByText('My Training', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Please sign in')).toHaveCount(0);
});

test('admin identity can read every P0-P5 console surface', async ({ page }) => {
  await assertAuthenticated(page);
  await page.goto('/admin');
  await waitForSentinel(page);
  test.skip(await page.locator('[data-tab="dashboard"]').count() === 0,
    'The captured Google account is not a Sentinel administrator.');
  for (const tab of ADMIN_TABS) await openAdminTab(page, tab);
});

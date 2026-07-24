import { expect, type Page } from '@playwright/test';

export const AUTH_STATE = 'e2e/.auth/google-storage-state.json';
export const ADMIN_TABS = [
  'dashboard', 'campaigns', 'lms', 'champions', 'recognition',
  'phishing', 'team', 'schedules', 'compliance'
] as const;

export async function waitForSentinel(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Sentinel', exact: true }).first()).toBeVisible();
  await page.waitForLoadState('networkidle').catch(() => undefined);
}

export async function assertAuthenticated(page: Page): Promise<void> {
  const response = await page.request.get('/api/auth/config');
  expect(response.ok()).toBeTruthy();
  const config = await response.json();
  expect(config.sso_enabled).toBe(true);
  expect(config.me, 'Google session is missing or expired; run npm run auth:google').toBeTruthy();
}

export async function openAdminTab(page: Page, tab: typeof ADMIN_TABS[number]): Promise<void> {
  const button = page.locator(`[data-tab="${tab}"]`);
  await expect(button).toBeVisible();
  await button.click();
  await expect(page).toHaveURL(new RegExp(`[?&]tab=${tab}(?:&|$)`));
  await expect(page.locator('#view')).not.toBeEmpty();
  await expect(page.getByText('Could not load this page')).toHaveCount(0);
  await expect(page.locator('#err')).not.toContainText('Error:');
  await page.waitForTimeout(250);
}

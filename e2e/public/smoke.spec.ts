import { test, expect } from '@playwright/test';
import { waitForSentinel } from '../lib/sentinel.js';

test('Sentinel is healthy and presents roster-gated Google sign-in', async ({ page, request }) => {
  const health = await request.get('/api/health');
  expect(health.ok()).toBeTruthy();
  expect(await health.json()).toMatchObject({ ok: true });

  const auth = await request.get('/api/auth/config');
  expect(auth.ok()).toBeTruthy();
  expect(await auth.json()).toMatchObject({ sso_enabled: true });

  await page.goto('/');
  await waitForSentinel(page);
  await expect(page.getByRole('link', { name: /sign in with google/i })).toBeVisible();
  await expect(page.getByText(/@openassets\.to account/i)).toBeVisible();
});

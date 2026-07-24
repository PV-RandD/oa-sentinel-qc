import { chromium } from '@playwright/test';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

dotenv.config({ path: path.resolve('e2e/.env.e2e') });
const baseURL = process.env.SENTINEL_BASE_URL || 'https://sentinel.openassets.to';
const authDir = path.resolve('e2e/.auth');
const stateFile = path.join(authDir, 'google-storage-state.json');
const profileDir = path.join(authDir, 'google-browser-profile');
fs.mkdirSync(authDir, { recursive: true });

console.log('Opening a dedicated QC browser. Sign in with your OpenAssets Google account.');
console.log('This does not use or modify your personal Chrome profile.');

const context = await chromium.launchPersistentContext(profileDir, {
  headless: false,
  channel: 'chromium',
  viewport: null,
  args: ['--start-maximized']
});
const page = context.pages()[0] || await context.newPage();
await page.goto(baseURL);
await page.waitForLoadState('networkidle').catch(() => undefined);

// Decide via the API, not DOM visibility — checking the sign-in link's
// visibility right after goto() races the SPA's own async render and can
// read "not visible" before it has ever painted, which previously caused
// this script to skip the login click entirely and fall straight into a
// no-op wait below (report success without ever getting a real cookie).
// Note: page.request has no configured baseURL, so this must be absolute —
// a relative path throws and the .catch() below would silently swallow it.
const alreadySignedIn = await page.request.get(new URL('/api/auth/config', baseURL).toString())
  .then((r) => r.json())
  .then((cfg) => Boolean(cfg.me))
  .catch((error) => {
    console.error('Auth-config pre-check failed (treating as signed out):', error.message);
    return false;
  });

try {
  if (!alreadySignedIn) {
    // Sentinel renders "Sign in with Google" in both the header chip and the
    // full-page gate overlay. The header chip sits underneath the full-page
    // overlay and intercepts clicks unreliably — the gate's own button (the
    // last match in DOM order) is the one that's actually visible/clickable.
    const signIn = page.getByRole('link', { name: /sign in with google/i }).last();
    await signIn.waitFor({ state: 'visible', timeout: 20_000 }).catch(async (error) => {
      await page.screenshot({ path: path.join(authDir, 'debug-sign-in-wait-failed.png') }).catch(() => undefined);
      console.error(`Sign-in link never appeared. Page title: "${await page.title().catch(() => '?')}", URL: ${page.url()}`);
      throw error;
    });
    // Wait for the click's own navigation to actually leave this page first.
    // Without this, the return-trip waitForURL below is trivially satisfied by
    // the CURRENT page (still on baseURL, no auth_error, not on /auth/) and
    // resolves instantly — racing ahead before the operator can sign in at all.
    await Promise.all([
      page.waitForURL((url) => url.hostname.includes('google.com'), { timeout: 15_000 }),
      signIn.click(),
    ]);
    console.log('Redirected to Google — complete sign-in in the window now.');

    await page.waitForURL(url =>
      url.origin === new URL(baseURL).origin &&
      !url.searchParams.has('auth_error') &&
      !url.pathname.startsWith('/auth/'), { timeout: 5 * 60_000 });
    console.log('Back on Sentinel — verifying the session...');
  } else {
    console.log('This browser profile already has a valid Sentinel session.');
  }
  await page.waitForFunction(async () => {
    const response = await fetch('/api/auth/config');
    const config = await response.json();
    return Boolean(config.me);
  }, { timeout: 30_000 });
  await context.storageState({ path: stateFile });
  console.log(`Google session captured at ${stateFile}`);
} catch (error) {
  console.error('Google login was not completed or the account is not on the active Sentinel roster.');
  throw error;
} finally {
  await context.close();
}

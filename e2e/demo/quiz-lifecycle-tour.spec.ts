import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { assertAuthenticated, waitForSentinel } from '../lib/sentinel.js';
import { newDemoClock, writeDemoManifest } from '../lib/demoClock.js';

const hasAuth = fs.existsSync(path.resolve('e2e/.auth/google-storage-state.json'));
const pause = Number(process.env.DEMO_STEP_PAUSE_MS || 1400);
const BASE_URL = process.env.SENTINEL_BASE_URL || 'https://sentinel.openassets.to';
// Not a secret — just the operator's email, used to click the right tile on
// Google's account-chooser screen. The actual sign-in never touches a
// password: the captured storage state already carries a live Google account
// session (from the one-time interactive `npm run auth:google`), so signing
// out of Sentinel and back in here replays that cached session.
const GOOGLE_ACCOUNT_EMAIL = process.env.SENTINEL_QC_GOOGLE_ACCOUNT || '';

const RUN_ID = new Date().toISOString().replace(/[:.]/g, '-');
const COURSE_TITLE = `QC Demo Quiz — ${RUN_ID}`;
const COURSE_CODE = `QC-QUIZ-${RUN_ID.replace(/\D/g, '').slice(-12)}`;

const QUESTIONS = [
  {
    prompt: 'What should you do if you receive an email asking you to reset your password unexpectedly?',
    choices: [
      'Click the link immediately',
      'Verify the sender before clicking any links',
      'Reply with your password to confirm',
      'Ignore it and delete without reporting',
    ],
    correctIndex: 1,
    explanation: 'Verifying the sender (or reporting to Security) confirms whether the request is legitimate before you interact with it.',
  },
  {
    prompt: 'Which of these is a strong password practice?',
    choices: [
      'Reusing the same password everywhere',
      'Writing your password on a sticky note',
      'Using a unique, password-manager-generated password',
      'Sharing your password with a trusted coworker',
    ],
    correctIndex: 2,
    explanation: 'A unique, randomly generated password per account limits the blast radius if one site is breached.',
  },
  {
    prompt: 'If you accidentally click a link in a simulated phishing test, what should you do?',
    choices: [
      'Report it to Security immediately',
      'Tell no one',
      'Click it again to see what happens',
      'Delete your browser history',
    ],
    correctIndex: 0,
    explanation: 'Simulated phishing tests are non-punitive — reporting helps Security measure and improve the program.',
  },
];

// Find the "My Training" card for our course by its unique title text, then
// climb to its card wrapper so scoped lookups (buttons/pills inside it) don't
// collide with other assignments the account may already have.
function trainingCard(page: import('@playwright/test').Page) {
  return page.getByText(COURSE_TITLE, { exact: true }).locator('xpath=ancestor::div[contains(@class, "rounded-2xl")][1]');
}

test('admin assigns a demo quiz and completes it end to end', async ({ page }) => {
  test.skip(!hasAuth, 'Run npm run auth:google before recording the demo.');
  // Generous: the functional steps take a couple of minutes, and finalizing
  // a ~5-minute 1440x900 video recording on context close takes real time too.
  test.setTimeout(600_000);
  const clock = newDemoClock();

  await test.step('Sign in with Google (start of the tour)', async () => {
    // Clear only Sentinel's own session cookie. The Google account session
    // loaded from the captured storage state is untouched, so the
    // account-chooser click below completes without any password prompt.
    await page.goto('/auth/logout');
    await page.goto('/');
    await waitForSentinel(page);
    const signIn = page.getByRole('link', { name: /sign in with google/i }).last();
    await expect(signIn).toBeVisible();
    clock.mark('Landing on the Sentinel sign-in gate, signed out');
    await page.waitForTimeout(pause);

    await signIn.click();
    clock.mark('Signing in with Google');

    if (GOOGLE_ACCOUNT_EMAIL) {
      const accountTile = page.getByText(GOOGLE_ACCOUNT_EMAIL, { exact: false }).first();
      const appeared = await accountTile.waitFor({ state: 'visible', timeout: 20_000 }).then(() => true).catch(() => false);
      if (appeared) await accountTile.click();
    }

    await page.waitForURL(
      (url) => url.origin === new URL(BASE_URL).origin && !url.searchParams.has('auth_error') && !url.pathname.startsWith('/auth/'),
      { timeout: 60_000 },
    );
    await waitForSentinel(page);
    await assertAuthenticated(page);
    clock.mark('Signed in to Sentinel');
    await page.waitForTimeout(pause);
  });

  await page.goto('/admin');
  await waitForSentinel(page);
  test.skip(await page.locator('[data-tab="dashboard"]').count() === 0,
    'A program_lead, liaison, or exec_sponsor Google account is required to assign training.');
  clock.mark('Opened the Sentinel Admin Console');
  await page.waitForTimeout(pause);

  const authConfig = await (await page.request.get('/api/auth/config')).json();
  const myEmail: string = authConfig.me;

  await test.step('Admin: create, staff, and publish the demo course', async () => {
    await page.locator('[data-tab="lms"]').click();
    await expect(page).toHaveURL(/[?&]tab=lms(?:&|$)/);
    clock.mark('Opening the LMS to create a new demo course');
    await page.waitForTimeout(pause);

    await page.locator('#ncreate').click();
    await page.locator('#ncode').fill(COURSE_CODE);
    await page.locator('#ntitle').fill(COURSE_TITLE);
    // Keep the bank/draw small (3/3) so every question we write is always
    // drawn — that lets the learner pass reliably by answering correctly.
    await page.locator('#npool').fill('3');
    await page.locator('#ndraw').fill('3');
    await page.waitForTimeout(pause / 2);
    await page.locator('#nccreate').click();
    await expect(page).toHaveURL(/[?&]module=\d+/);
    await expect(page.getByRole('heading', { name: COURSE_TITLE })).toBeVisible();
    clock.mark(`Course "${COURSE_TITLE}" created as a draft`);
    await page.waitForTimeout(pause);

    // A course can publish with zero materials, but the exam only unlocks
    // once at least one material exists AND is marked viewed — add one.
    await page.locator('#vaddBtn').click();
    await page.locator('#mTitle').fill('QC Demo Material');
    await page.locator('#mUrl').fill('https://youtu.be/jNQXAC9IVRw');
    await page.locator('#mSave').click();
    await expect(page.getByText('QC Demo Material')).toBeVisible();
    clock.mark('Added a training material');
    await page.waitForTimeout(pause);

    for (const [i, q] of QUESTIONS.entries()) {
      await page.locator('#qaddBtn').click();
      await page.locator('#qm-prompt').fill(q.prompt);
      for (let ci = 0; ci < 4; ci += 1) {
        await page.locator(`#qc${ci}`).fill(q.choices[ci]);
      }
      await page.locator(`input[name="qcorrect"][value="${q.correctIndex}"]`).check();
      await page.locator('#qm-expl').fill(q.explanation);
      await page.locator('#qm-save').click();
      await expect(page.getByText(q.prompt)).toBeVisible();
      clock.mark(`Added exam question ${i + 1} of ${QUESTIONS.length}`);
      await page.waitForTimeout(pause / 2);
    }

    await page.locator('#cpub').click();
    await expect(page.getByText('Published', { exact: true }).first()).toBeVisible();
    clock.mark('Published the course — now assignable');
    await page.waitForTimeout(pause);
  });

  await test.step('Admin: assign the demo quiz to myself', async () => {
    await page.locator('#crelease').click();
    await page.locator('input[name="rl-aud"][value="users"]').check();

    const people: Array<{ id: number; email: string }> = await (
      await page.request.get('/api/admin/users?assignable=1')
    ).json();
    const myself = people.find((p) => p.email === myEmail);
    if (!myself) throw new Error(`Signed-in account ${myEmail} was not found in the assignable roster.`);
    await page.locator(`.rel-user[value="${myself.id}"]`).check();
    // Uncheck the notification email — this is a QC run, not a real training push.
    await page.locator('#rl-email').uncheck();
    clock.mark('Assigning the demo quiz to myself');
    await page.waitForTimeout(pause / 2);

    await page.locator('#rl-go').click();
    await expect(page.getByRole('heading', { name: 'Release complete' })).toBeVisible();
    await page.locator('#releaseDone').click();
    clock.mark('Assignment created — now visible in My Training');
    await page.waitForTimeout(pause);
  });

  await test.step('Learner: take and pass the assigned quiz', async () => {
    await page.goto('/learn');
    await waitForSentinel(page);
    await expect(page.getByText('My Training', { exact: true }).first()).toBeVisible();
    clock.mark('Switching to My Training as the learner');
    await page.waitForTimeout(pause);

    await trainingCard(page).getByRole('button', { name: 'Open course' }).click();
    await expect(page.getByRole('heading', { name: COURSE_TITLE })).toBeVisible();
    clock.mark('Opening the assigned quiz');
    await page.waitForTimeout(pause);

    await page.locator('.watch').click();
    await expect(page.getByText('✓ viewed')).toBeVisible();
    clock.mark('Marking the training material as viewed');
    await page.waitForTimeout(pause);

    await page.locator('#startExam').click();
    await expect(page.getByText('answer keys are never sent to the browser')).toBeVisible();
    clock.mark('Starting the exam');
    await page.waitForTimeout(pause);

    // Question order is server-shuffled per attempt, so match each rendered
    // card back to a known prompt by text rather than assuming index order.
    const questionCards = page.locator('[data-question-card]');
    const count = await questionCards.count();
    for (let i = 0; i < count; i += 1) {
      const cardEl = questionCards.nth(i);
      const cardText = await cardEl.innerText();
      const matched = QUESTIONS.find((q) => cardText.includes(q.prompt));
      if (!matched) throw new Error(`Could not match rendered question to a known prompt: ${cardText}`);
      await cardEl.getByText(matched.choices[matched.correctIndex], { exact: true }).click();
    }
    clock.mark('Answering all questions correctly');
    await page.waitForTimeout(pause);

    await page.locator('#submitExam').click();
    await page.locator('#confirmSubmit').click();
    clock.mark('Submitting the exam for server-side grading');
    await page.waitForTimeout(pause);

    await expect(page.getByText('Passed', { exact: true }).first()).toBeVisible();
    clock.mark('Exam passed — completion recorded');
    await page.waitForTimeout(pause * 2);
    await page.locator('#resultClose').click();

    await page.locator('#backCourse').click();
    await page.locator('#showCert').click();
    await expect(page.getByText('Certificate of Completion')).toBeVisible();
    clock.mark('Viewing the issued certificate');
    await page.waitForTimeout(pause * 2);
    await page.locator('#backCourses').click();
  });

  await test.step('Verify the result persisted server-side', async () => {
    await page.reload();
    await waitForSentinel(page);
    await expect(page.getByText('My Training', { exact: true }).first()).toBeVisible();
    await expect(trainingCard(page).getByRole('button', { name: 'View certificate' })).toBeVisible();
    clock.mark('Reloaded — completion and certificate are stored in the database');
    await page.waitForTimeout(pause * 2);
  });

  // Let Playwright's own fixture close the context and finalize the video —
  // manually calling context.close() + video.saveAs() here previously hung
  // indefinitely on this environment. video.path() returns the video's
  // predetermined destination immediately, without waiting for the context
  // to close, so recording the manifest here is still safe.
  const video = page.video();
  if (video) {
    const out = await video.path();
    writeDemoManifest(path.resolve('.qc/quiz-demo-manifest.json'), {
      videoPath: out,
      runId: RUN_ID,
      courseTitle: COURSE_TITLE,
      marks: clock.marks,
    });
  }
});

# Sentinel QC Automation — Product Requirements and Expected Behaviors

**Document status:** Draft for review  
**System under test:** [Sentinel](https://sentinel.openassets.to/)  
**Automation repository:** `oa-sentinel-qc`  
**Application source:** `../oa-sentinel`  
**Primary product specification:** Security Champions Program in Notion  
**Last updated:** 2026-07-23

## 1. Purpose

This document defines what the Sentinel QC automation must test, the expected
behavior of each product area, and the evidence required to call a run
successful.

Sentinel is OpenAssets' internal Security Champions and Awareness platform. It
combines:

- Google SSO and roster-controlled access.
- Employee security-awareness training and exams.
- Training assignments, completion tracking, and certificates.
- Simulated phishing campaign management and risk scoring.
- Recurring awareness campaigns, reminders, and manager escalation.
- Security Champion profiles and activity approval.
- Points, badges, levels, leaderboards, and recognition.
- Management dashboards and compliance exports.

The automation has two related purposes:

1. Detect functional regressions in the deployed Sentinel application.
2. Produce a clear, continuous video that demonstrates the tested Sentinel
   experience to stakeholders.

This document describes the desired coverage. Implementing a scenario in the
test suite does not change its expected behavior.

## 2. Product goals represented by the QC suite

The suite must demonstrate that Sentinel:

- Admits the correct employee through Google SSO.
- Rejects or blocks users who are not eligible.
- Applies role-based permissions consistently.
- Gives employees access to only their own training and recognition data.
- Gives managers useful visibility into their teams.
- Gives authorized administrators the tools needed to operate P0–P5.
- Preserves data integrity across assignments, exams, phishing events,
  Champion activities, points, badges, certificates, and exports.
- Fails clearly when an external dependency is unavailable.
- Provides a coherent product journey suitable for a recorded demonstration.

## 3. Scope

### 3.1 In scope

#### P0 — Foundations

- Public availability and health.
- Google OAuth/OIDC login.
- Active-roster gating.
- OpenAssets-domain restriction.
- Session persistence and logout.
- User identity display.
- Role-based access control.
- User, team, and manager relationships.
- Read-only verification of audit-sensitive administrative surfaces.

#### P1 — Awareness LMS

- Course catalog and lifecycle visibility.
- Course materials.
- Question-bank readiness.
- Course publishing state.
- Campaign-based training assignment.
- Learner assignment status.
- Material completion.
- Randomized server-created exams.
- Exam validation and submission.
- Pass/fail calculation.
- Completion and certificate behavior.
- Admin, manager, and learner reporting.

#### P2 — Phishing

- Phishing template management surfaces.
- Audience selection.
- Campaign launch validation.
- Offline/disabled integration presentation.
- Campaign results and synchronization presentation.
- Sent/opened/clicked outcome display.
- Risk score v1 display.
- Internal educational landing page.

#### P3 — Recurring campaign engine

- Schedule list and lifecycle presentation.
- Cadence and audience configuration.
- Scheduler execution behavior.
- Cross-cycle deduplication.
- Reminder logging.
- Overdue escalation.
- Manager dashboard.

#### P4 — Champions Hub

- Champion profiles.
- Apprentice, Champion, and Lead tiers.
- Active/inactive status.
- Team coverage.
- One-active-Champion-per-team rule.
- Champion activity submission.
- Admin recording on behalf of a Champion.
- Approval and rejection workflow.
- Activity history.

#### P5 — Gamification and compliance

- Points ledger.
- Event deduplication.
- Badge catalog and badge awards.
- Champion levels.
- Individual and team leaderboards.
- Recognition summary.
- Training and Champion certificates.
- Maturity/coverage presentation.
- Compliance CSV exports.

#### Cross-cutting quality

- Navigation.
- Loading and empty states.
- User-facing error messages.
- Responsive behavior at a desktop presentation viewport.
- No obvious browser console errors on the tested route.
- No failed first-party API requests on a successfully loaded view.
- Video capture and test evidence.

### 3.2 Explicitly out of scope

- All feedback-widget code, UI, APIs, and behavior.
- Testing or reviewing `widget.js`, `widget-core.js`, or `widget-core.css`.
- Sending a real phishing message to the company or a real external mailbox.
- Production SPF, DKIM, or DMARC validation.
- Production AWS SES configuration.
- Testing Slack, Teams, or SMTP delivery to real users.
- Creating, changing, deactivating, or deleting real employee records unless a
  dedicated disposable test fixture has been approved.
- Approving or rejecting a real employee's activity.
- Completing a real employee's training on their behalf.
- Automatic GitHub, external lab, or CTF ingestion, which is deferred.
- SCIM and direct HRIS synchronization, which are deferred.
- Automated remedial training for repeat phishing clickers, which is deferred.
- Phishing self-report and mean-time-to-report metrics. The user-facing
  self-report feature was intentionally removed as gameable.
- Destructive production testing.
- Load, penetration, and disaster-recovery testing.

## 4. Users and roles

### 4.1 Employee

An employee is an active rostered user. The employee must:

- Sign in with an eligible Google account.
- See only their own assignments, progress, exams, certificates, points, and
  badges.
- Not see the Admin Console.
- Not access manager- or administrator-only APIs.

### 4.2 Manager

A manager is an active rostered user with the `manager` role and valid team
relationships. The manager must:

- Have the complete employee experience.
- See team completion and overdue information for the team they manage.
- Not receive unrestricted program-administration access.
- Not see unrelated teams' private user-level data.

### 4.3 Champion

A Champion may have a base user role of `champion` and/or an associated active
Champion profile. The Champion must:

- Have the employee learning and recognition experience.
- View relevant Champion activity.
- Submit activity for themselves.
- Not approve their own pending activity unless an administrator role also
  explicitly grants that power.

Champion tiers are:

- `apprentice`: onboarding and completing the core curriculum.
- `champion`: active security duties and team ownership.
- `lead`: mentoring and broader program leadership.

### 4.4 Program Lead

The `program_lead` is an administrator. The Program Lead must be able to operate
the full Admin Console, including courses, campaigns, Champions, phishing,
schedules, recognition configuration, teams, users, and compliance views.

### 4.5 Liaison

The `liaison` is an administrator with day-to-day program support authority. For
the current application, this role is expected to have Admin Console access.

### 4.6 Executive Sponsor

The `exec_sponsor` is an administrator with organization-level visibility. For
the current application, this role is expected to have Admin Console access.
Executive-exempt users must not be included in audiences that explicitly
exclude executives.

## 5. Test environments and data policy

### 5.1 Primary environment

The primary black-box target is:

`https://sentinel.openassets.to/`

The environment must:

- Return the Sentinel application over HTTPS.
- Expose `/api/health`.
- Have Google SSO enabled.
- Have a reachable database.
- Contain an approved test roster.

### 5.2 Google identity

The suite must use the operator's real rostered OpenAssets Google identity for
authentication. It must not store or automate the Google password.

The one-time authentication setup must:

1. Open a dedicated Playwright/Chromium profile.
2. Let the operator complete Google login interactively.
3. Wait until Sentinel reports an authenticated user.
4. Save browser storage state under `e2e/.auth/`.
5. Keep that directory git-ignored.

The automation must never:

- Use the operator's personal Chrome profile.
- Read saved passwords from a personal browser.
- Commit session cookies.
- Print tokens or cookies in logs.
- Reuse a session after Sentinel reports it as invalid.

### 5.3 Test personas

Full role coverage ultimately requires dedicated test identities:

| Persona | Required role/state | Primary use |
|---|---|---|
| QC employee | active employee | learner privacy and training |
| QC manager | active manager with direct reports | team dashboard |
| QC Champion | active Champion profile | activity submission |
| QC admin | program_lead or liaison | full P0–P5 administration |
| QC inactive user | inactive roster entry | access rejection |
| QC unknown account | allowed domain but absent from roster | roster-gate rejection |

The initial recorded demo may use one admin identity if that identity can access
both My Training and the Admin Console. Scenarios requiring other roles must be
reported as blocked until the corresponding persona is available; they must not
be falsely marked passed.

### 5.4 Mutation policy

Tests are divided into:

- **Read-only:** safe against the deployed environment and permitted by
  default.
- **Fixture mutation:** permitted only against records created and uniquely
  named by the current run.
- **External mutation:** sending notifications or phishing messages; disabled
  by default.
- **Destructive:** delete/deactivate/archive operations; excluded from the
  standard deployed run.

Fixture names must include a run identifier, for example:

`QC 20260723T153000Z — Phishing Awareness`

Cleanup must target only the exact fixture IDs created by the run. If cleanup is
not safe or supported, the test must avoid creating the fixture.

## 6. Global pass/fail rules

A scenario passes only when:

- Every required assertion passes.
- No required step is skipped.
- The expected page or API response loads within its timeout.
- No first-party request required by the view returns an unexpected 4xx/5xx.
- No uncaught page exception occurs.
- The UI shows no generic error panel.
- The UI shows no stale error inherited from a previous page.

A scenario is blocked when:

- A required test persona is unavailable.
- The captured Google session is missing or expired.
- The test account is not on the active roster.
- An approved external dependency is unavailable and the scenario requires it.
- Required test data has not been provided.

A blocked scenario is not a pass.

A scenario fails when:

- Actual behavior contradicts the expected behavior.
- The application silently ignores an invalid operation.
- Access control permits a forbidden action.
- Data displayed to one user belongs to an unauthorized user or team.
- A product error prevents completion.

## 7. Cross-cutting expected behavior

### QC-GLOBAL-001 — Application identity

**Expected behavior**

- The browser title and page identify the product as Sentinel.
- The header displays "Sentinel".
- The product is described as Security Champions/Awareness.
- The interface does not expose development stack traces or secrets.

### QC-GLOBAL-002 — Stable navigation

**Expected behavior**

- Selecting a navigation tab loads the corresponding view.
- The selected tab is visually active.
- Admin tabs update the URL with `?tab=<name>`.
- Refreshing a recognized tab URL restores that tab.
- Unknown tab parameters fall back safely to Dashboard.
- Errors on one tab do not remain visible after navigating to another tab.

### QC-GLOBAL-003 — Error handling

**Expected behavior**

- A failed view presents a human-readable error.
- Admin view failures offer a Retry action.
- The application does not blank the full page.
- Permission errors explain that the user lacks access.
- Authentication errors route an unauthenticated user to login.

### QC-GLOBAL-004 — Empty states

**Expected behavior**

- Empty lists show an explanatory empty state.
- Empty state text does not imply that data exists.
- Actions available to the current role remain discoverable.
- Empty state rendering does not throw a browser exception.

### QC-GLOBAL-005 — Tables

Where table controls are present:

- Search filters visible rows.
- Sorting changes row order and indicates direction.
- Page-size controls change the visible row count when enough data exists.
- Previous/next controls honor the first and last page.
- Refresh reloads current data.
- Empty tables remain usable.

### QC-GLOBAL-006 — Feedback exclusion

**Expected behavior**

- The QC suite neither locates nor interacts with feedback controls.
- Feedback API traffic is ignored by network assertions.
- Feedback-widget source changes do not affect the Sentinel functional verdict.
- A feedback-widget failure cannot fail the product suite.

## 8. P0 — Foundations requirements

### QC-P0-001 — Health endpoint

**Precondition:** Environment is deployed.

**Steps**

1. Request `GET /api/health`.

**Expected behavior**

- Response is HTTP 200.
- Response is JSON.
- `ok` is `true`.
- The response does not contain credentials or stack traces.

### QC-P0-002 — Google SSO configuration

**Steps**

1. Request `GET /api/auth/config` without a session.

**Expected behavior**

- Response is HTTP 200.
- `sso_enabled` is `true`.
- No authenticated email is asserted when no valid session exists.
- Production does not expose the development acting-as selector.

### QC-P0-003 — Sign-in gate

**Precondition:** No Sentinel session.

**Steps**

1. Open `/`.

**Expected behavior**

- A full-page Sentinel sign-in experience is visible.
- "Sign in with Google" is visible.
- The page instructs the user to use an `@openassets.to` account.
- Admin content is not visible behind the gate.

### QC-P0-004 — Successful Google login

**Precondition:** Google account is in the allowed domain and active roster.

**Steps**

1. Select "Sign in with Google".
2. Complete Google authentication.
3. Return to Sentinel.

**Expected behavior**

- Google redirects back to Sentinel's configured callback.
- Sentinel creates a signed session.
- The user reaches the correct product surface for their role.
- The header identifies the signed-in user and role.
- The application does not expose the OAuth code or token.

### QC-P0-005 — Domain restriction

**Precondition:** Google account is outside the allowed OpenAssets domain.

**Expected behavior**

- Access is denied.
- No Sentinel session is created.
- No user record is auto-created.
- A clear allowed-domain error is displayed.

### QC-P0-006 — Unknown roster user

**Precondition:** Account is in the allowed domain but is not on the approved
active roster; auto-provisioning is not approved for production.

**Expected behavior**

- Access is denied.
- The UI says the account does not have access yet and advises contacting an
  administrator.
- The user cannot call protected APIs.

### QC-P0-007 — Inactive roster user

**Precondition:** User exists but `active` is false/0.

**Expected behavior**

- Login is rejected.
- Existing inactive role data is not sufficient to enter the product.
- Protected APIs return an authentication/authorization error.

### QC-P0-008 — Session persistence

**Steps**

1. Sign in.
2. Reload.
3. Navigate between `/learn` and an allowed `/admin` route.

**Expected behavior**

- The authenticated identity persists.
- The user is not asked to sign in again while the session is valid.
- Role permissions remain consistent after reload.

### QC-P0-009 — Logout

**Steps**

1. Select Sign out.
2. Revisit a protected route.

**Expected behavior**

- Session cookie is cleared.
- The user returns to the sign-in experience.
- Browser Back or refresh does not restore protected data from the application.

### QC-P0-010 — Learner/admin routing

**Expected behavior**

- Employee, manager, and Champion base roles entering `/admin` are redirected
  to `/learn` unless they also hold an explicitly supported admin role.
- Program Lead, Liaison, and Executive Sponsor can enter the Admin Console.
- Admin users can switch from Admin Console to My Training.
- Non-admin users do not see the Admin Console switch.

### QC-P0-011 — Roster display and relationships

**Expected behavior**

- Active users show a name, email, role, active state, and team where supplied.
- Manager relationships are reflected in manager reporting.
- A user belongs to at most one team in the UI.
- Role labels are human-readable.
- Unknown or malformed role values are rejected by mutation APIs.

### QC-P0-012 — Role authorization

For each protected API and action:

- Unauthorized users receive 401 or 403.
- Hiding a button is not the only protection; the server also enforces access.
- Manager visibility is constrained to the manager's scope.
- Learners cannot access answer keys, admin rosters, or unrelated completions.

## 9. P1 — Awareness LMS requirements

### QC-P1-001 — Course list

**Expected behavior**

- Admin LMS displays all relevant courses.
- Each course shows title, track, status, threshold/readiness information, and
  available actions.
- Draft, published, and archived states are distinguishable.
- An empty catalog explains that no courses exist.

### QC-P1-002 — Create-course validation

**Mutation class:** Fixture mutation.

**Expected behavior**

- A course requires a meaningful title.
- Track accepts supported values such as `awareness` and `champion`.
- New courses begin in Draft.
- New courses are not assignable until published.
- The new record is visible after successful creation.

### QC-P1-003 — Course materials

**Expected behavior**

- A course supports zero or more materials.
- Supported material links include YouTube and Google Drive/Docs resources.
- Material title and link render safely.
- Invalid or missing URLs receive a clear validation error.
- Removing a material requires confirmation.

### QC-P1-004 — Question bank

**Expected behavior**

- Questions can be entered manually or imported by CSV.
- Each question has prompt, choices, correct answer, and optional explanation.
- The server retains the answer key; learner exam-start responses do not expose
  it.
- The UI displays whether the bank is large enough for the configured draw.

### QC-P1-005 — Publish readiness

**Expected behavior**

- A course cannot be published if the question bank is smaller than the exam
  draw requirement.
- Validation describes what is missing.
- A ready Draft can be published.
- A Published course is clearly labeled Published.
- An Archived course is no longer assignable.

### QC-P1-006 — Release/assignment

**Mutation class:** Fixture mutation.

**Expected behavior**

- Only published courses can be released.
- Supported audiences include whole company, team, selected people, and
  Champions.
- Executive-exempt users are omitted from whole-company audiences where the
  product states that executives are excluded.
- A due date is required.
- Assignment creation reports assigned and already-enrolled counts accurately.
- Duplicate release does not silently create duplicate active assignments for
  the same course/campaign/user relationship.
- The assignment becomes visible in My Training.

### QC-P1-007 — Learner assignment list

**Expected behavior**

- My Training shows only assignments belonging to the authenticated learner.
- Summary counts agree with visible assignment data.
- Status uses Assigned, In progress, or Completed consistently.
- Due dates and overdue states are understandable.
- Completed assignments expose a certificate action when a certificate exists.
- No assignment state shows an explanatory message.

### QC-P1-008 — Course access

**Expected behavior**

- Opening an assignment shows the correct course/campaign.
- Materials show viewed/not-viewed state.
- Exam history belongs to the current assignment and learner.
- A learner cannot open another user's assignment by changing the ID.

### QC-P1-009 — Material completion

**Mutation class:** Learner fixture mutation.

**Expected behavior**

- "Mark as viewed" records the material once.
- Repeated requests are idempotent.
- Viewed state persists after reload.
- Exam availability updates when all required materials are viewed.

### QC-P1-010 — Start exam

**Mutation class:** Learner fixture mutation.

**Expected behavior**

- Exam start is disabled until readiness requirements are met.
- Starting an exam returns the configured number of questions.
- Questions are drawn from the course bank.
- Correct-answer keys are absent from browser/API payloads.
- Threshold and question count are displayed.

### QC-P1-011 — Exam validation

**Expected behavior**

- Submitting with unanswered questions is blocked.
- The UI identifies missing question numbers.
- The learner can jump to a missing question.
- Selecting answers updates completion progress.
- A confirmation step appears before final submission.

### QC-P1-012 — Server grading

**Mutation class:** Learner fixture mutation.

**Expected behavior**

- The server grades the submitted answers.
- Score equals correct answers divided by total questions.
- Pass is awarded when score is at or above the configured threshold.
- Fail is awarded below the threshold.
- Result review shows correct/total and explanations as designed.
- Browser-provided scores or pass flags are ignored.

### QC-P1-013 — Completion and certificate

**Expected behavior**

- Passing the exam completes the assignment.
- Completion is recorded once.
- A certificate is created once.
- Certificate includes learner, course/recognition title, issue date, and a
  certificate number.
- Reloading does not duplicate completion, points, badges, or certificate.
- A failed attempt does not create a completion certificate.

### QC-P1-014 — Retake

**Expected behavior**

- A learner may retake according to current product policy.
- Retake does not erase prior attempt history.
- The latest and/or best outcome is represented consistently.
- Repeated passes do not duplicate one-time rewards.

## 10. P2 — Phishing requirements

### QC-P2-001 — Phishing configuration

**Expected behavior**

- Admin can see whether the GoPhish integration is enabled/configured.
- Disabled or offline mode is described without claiming a real send occurred.
- Secrets such as API keys and SMTP credentials are never rendered.

### QC-P2-002 — Template list

**Expected behavior**

- Templates display name, sender identity, subject, and appropriate actions.
- Rich HTML content is handled safely.
- Tracked-link placeholders are preserved as required by the integration.
- Empty state is clear.

### QC-P2-003 — Template validation

**Mutation class:** Fixture mutation.

**Expected behavior**

- Required sender, subject, and body fields are validated.
- Sender-domain restrictions are enforced.
- Unsafe or malformed input does not break the page.
- Delete requires confirmation and respects dependencies.

### QC-P2-004 — Campaign launch form

**Expected behavior**

- Admin can select a template and audience.
- Audiences include all eligible staff, team, and Champions where supported.
- An empty audience is rejected.
- Missing template is rejected.
- Campaign name and required configuration are validated.

### QC-P2-005 — Offline launch behavior

**Expected behavior**

- When GoPhish is disabled, Sentinel uses its documented offline/stub behavior.
- UI does not claim that an external email was delivered.
- Campaign state is still testable without external network delivery.
- The application remains responsive.

### QC-P2-006 — Live launch behavior

**External mutation; excluded from standard run.**

When explicitly enabled in a sandbox:

- Sentinel calls GoPhish with the correct template, audience, sending profile,
  and landing URL.
- Failure is recorded clearly.
- A failed send is not reported as successful.

### QC-P2-007 — Event synchronization

**Expected behavior**

- Synchronization imports sent/opened/clicked events.
- Repeating sync is idempotent.
- Imported totals agree with displayed campaign data.
- New-event count is reported.
- A remote failure produces a recoverable error.

### QC-P2-008 — Educational landing page

**Expected behavior**

- A tracked click reaches the internal awareness page.
- The page clearly states that the message was a simulation.
- Educational content is non-punitive.
- The event is attributed to the intended test target.
- Invalid/expired tokens do not expose another user's identity.

### QC-P2-009 — Risk score v1

**Expected behavior**

- Click events increase risk.
- Open events may mildly increase risk according to the implemented formula.
- Training completion decreases risk.
- No-click is treated as the desired phishing outcome.
- Repeat clickers can be flagged.
- No report-rate metric or self-report action is presented as implemented.

## 11. P3 — Recurring campaign requirements

### QC-P3-001 — Schedule list

**Expected behavior**

- Each schedule shows name, course/module, cadence, audience, due-day policy,
  active state, and relevant timing.
- Empty state is clear.
- Active and paused schedules are distinguishable.

### QC-P3-002 — Create schedule

**Mutation class:** Fixture mutation.

**Expected behavior**

- Supported cadences include quarterly, monthly, weekly, and daily.
- Course/module is required and eligible.
- Audience is required and valid.
- Due-date offset is validated.
- New schedule is visible after creation.

### QC-P3-003 — Pause/resume

**Mutation class:** Fixture mutation.

**Expected behavior**

- Pausing stops future cycle creation.
- Existing campaigns and assignments remain.
- Resuming permits future eligible cycles.
- State persists after reload.

### QC-P3-004 — Scheduler run

**Mutation class:** Fixture mutation.

**Expected behavior**

- Manual run evaluates active schedules.
- Eligible schedule creates the current period's campaign.
- Audience resolver creates correct assignments.
- The UI reports campaigns created, reminders, and escalations.
- An ineligible or paused schedule creates nothing.

### QC-P3-005 — Cross-cycle deduplication

**Expected behavior**

- Re-running in the same schedule period does not create a duplicate campaign.
- A later eligible period can create a new campaign.
- Deduplication is bound to schedule and period, not only campaign name.

### QC-P3-006 — Reminder behavior

**Expected behavior**

- Incomplete assignments approaching/past due date create appropriate reminder
  records.
- Completed assignments do not receive completion reminders.
- Repeated scheduler runs do not create uncontrolled duplicate notices.
- Offline mode records notification intent without claiming delivery.

### QC-P3-007 — Manager escalation

**Expected behavior**

- Overdue users with a valid manager relationship can trigger escalation.
- Escalation identifies the correct manager and assignment.
- Users without a manager are handled without crashing the scheduler.
- Managers see only their relevant overdue users.

### QC-P3-008 — Manager dashboard

**Expected behavior**

- Completion summary agrees with team assignment data.
- Overdue list includes learner, campaign/course, due date, and overdue duration.
- Notification history is understandable.
- Unauthorized users receive a role-specific denial rather than org-wide data.

## 12. P4 — Champions Hub requirements

### QC-P4-001 — Champion coverage

**Expected behavior**

- Dashboard shows total teams, covered teams, and coverage percentage.
- Per-team coverage agrees with active Champion profiles.
- Inactive Champions do not count as active coverage.
- A no-team edge case does not divide by zero or show misleading percentages.

### QC-P4-002 — Add Champion

**Mutation class:** Fixture mutation.

**Expected behavior**

- Champion links to an existing user.
- Tier accepts apprentice, Champion, or Lead.
- Status begins according to the current creation policy.
- Duplicate invalid profiles are rejected.
- Adding a second active Champion to a team is rejected when the one-active-
  Champion-per-team rule applies.

### QC-P4-003 — Champion list

**Expected behavior**

- List shows user, team, tier, status, and relevant timestamps/history.
- Tier labels and descriptions are human-readable.
- Active/inactive state is clear.
- Empty state is clear.

### QC-P4-004 — Submit activity

**Mutation class:** Champion fixture mutation.

Supported activity types include:

- Threat modeling.
- Secure code review.
- Lab.
- CTF.
- Mentoring.
- Incident support.

**Expected behavior**

- Champion can submit activity for themselves.
- Required type, date, title/description, and evidence rules are validated.
- New self-reported activity enters Pending.
- A non-admin cannot submit for another Champion.

### QC-P4-005 — Admin-recorded activity

**Mutation class:** Fixture mutation.

**Expected behavior**

- Authorized admin can record activity for a selected Champion.
- Attribution distinguishes submitter/recorder and Champion.
- Approval state follows the defined admin-recording policy.
- Audit history preserves the action.

### QC-P4-006 — Approve activity

**Mutation class:** Fixture mutation.

**Expected behavior**

- Only an authorized administrator can approve.
- Pending becomes Approved once.
- Approval records reviewer and time.
- Points/badges caused by approval are awarded once.
- Repeated approval does not duplicate rewards.

### QC-P4-007 — Reject activity

**Mutation class:** Fixture mutation.

**Expected behavior**

- Only an authorized administrator can reject.
- Rejection reason is required.
- Pending becomes Rejected.
- Rejected activity does not award positive points.
- History retains the rejection reason and reviewer.

### QC-P4-008 — Activity history

**Expected behavior**

- Recent and full views contain the same underlying records.
- Filters/status labels agree with data.
- Activity detail is readable.
- CSV export matches visible/eligible records.

## 13. P5 — Gamification and compliance requirements

### QC-P5-001 — Append-only points ledger

**Expected behavior**

- Each point event includes user, reason, amount, and timestamp.
- Positive and adjustment events are clearly represented.
- Existing events are not silently overwritten.
- Event deduplication prevents repeated credit for the same source event.
- User total equals the sum of applicable ledger events.

### QC-P5-002 — Point rules

**Expected behavior**

- Admin can view configured rules.
- Labels and machine reasons are distinguishable.
- Editing a rule follows confirmation/recalculation policy.
- Recalculation is explicit and does not occur accidentally.
- Unsupported rule values are rejected.

### QC-P5-003 — Badge catalog

**Expected behavior**

- Badge catalog displays badge name, criteria/description, and state.
- Automated badge awards occur only when criteria are met.
- A badge is not awarded twice to the same user for the same achievement.
- Permanent badge history remains visible.

### QC-P5-004 — Champion level

**Expected behavior**

- Level is derived from accumulated points and configured thresholds.
- Boundary values produce the correct level.
- Level increases when threshold is crossed.
- UI does not show a level above the user's point total.

Default program levels described by the specification are:

- Copper: 100 points.
- Silver: 400 points.
- Gold: 1,000 points.
- Platinum: 2,000 points.
- Diamond: 3,500 points.

If deployed configuration differs, the UI and API must consistently use the
configured values and the difference must be documented.

### QC-P5-005 — Individual leaderboard

**Expected behavior**

- Users are ordered by period points according to product rules.
- Displayed totals agree with the ledger for the selected period.
- Ties are deterministic or visibly tied.
- Period selection changes the included events.
- CSV agrees with the UI/API.

### QC-P5-006 — Team leaderboard

**Expected behavior**

- Team totals aggregate eligible member points.
- User/team membership is applied consistently.
- Unassigned users do not appear under an unrelated team.
- CSV agrees with the UI/API.

### QC-P5-007 — Recognition summary and insights

**Expected behavior**

- Summary cards load without breaking when data is absent.
- "Most active Champion" is derived from eligible activity.
- "Most improved team" is omitted or shown as unavailable when insufficient
  longitudinal data exists.
- Last-updated information is understandable.

### QC-P5-008 — Training certificate

**Expected behavior**

- Issued only after a valid passing completion.
- Contains correct learner/course identity and unique number.
- Can be reopened from My Training.
- Another learner cannot access it by guessing an ID.

### QC-P5-009 — Security Champion certificate

**Expected behavior**

- Issued only when configured Champion criteria are met.
- Contains the correct person and recognition.
- Duplicate processing does not issue duplicate certificates.

### QC-P5-010 — Compliance completion view/export

**Expected behavior**

- Completion table includes learner, course/campaign, status/score, and relevant
  completion evidence.
- CSV downloads successfully for an authorized role.
- CSV header and row shape are stable.
- Export rows agree with database/UI records.
- Spreadsheet-formula injection is neutralized for user-controlled values.

### QC-P5-011 — Additional compliance exports

The suite must verify authorized download and shape for:

- Completion records.
- Point events.
- Badge awards.
- Champion activity.
- Certificates.
- Team coverage.
- Individual leaderboard where offered.
- Team leaderboard where offered.

Exports must:

- Return a CSV content type or downloadable CSV.
- Include a header.
- Contain no secrets.
- Respect authorization.
- Remain valid when the dataset is empty.

## 14. Security and privacy requirements

### QC-SEC-001 — Server-side authorization

- Every protected operation is denied without a valid session.
- Every admin operation checks role on the server.
- Direct URL/API access cannot bypass hidden UI controls.

### QC-SEC-002 — Exam secrecy

- Correct answers are not included in exam-start payloads.
- Learner cannot submit a client-computed score.
- Review details are returned only after the allowed grading event.

### QC-SEC-003 — Session security

- Session cookie is not accessible to JavaScript if configured HttpOnly.
- HTTPS deployments use Secure cookie behavior.
- Invalid/tampered session signatures are rejected.
- Logout invalidates browser access.

### QC-SEC-004 — Input safety

- User-provided names, descriptions, templates, and evidence do not execute
  arbitrary script in list/detail views.
- Rich phishing templates are handled according to the intended sanitization
  policy.
- CSV exports prevent spreadsheet-formula injection.

### QC-SEC-005 — Privacy boundaries

- Learner sees only their own training, attempts, certificates, points, and
  badges.
- Manager sees only authorized team data.
- Unknown IDs do not disclose whether another user's record exists.
- Errors do not expose database URIs, tokens, OAuth secrets, or stack traces.

### QC-SEC-006 — Auditability

Material administrative changes must produce enough evidence to identify:

- Actor.
- Action.
- Target.
- Time.
- Relevant before/after state or event details.

The standard production video is read-only and does not need to display
sensitive audit details.

## 15. Recorded demo requirements

### 15.1 Video objective

The video must show one understandable Sentinel journey rather than a rapid
collection of disconnected test clips.

The preferred video uses a rostered administrator who also has My Training
access.

### 15.2 Video sequence

The default sequence is:

1. Start from an authenticated Sentinel session.
2. Show the signed-in identity.
3. Show My Training summary and assignments.
4. Show learner Recognition.
5. Show My Champion Activity when available for the role.
6. Switch to Admin Console.
7. Show Dashboard.
8. Show Campaigns.
9. Show LMS courses and exam readiness.
10. Show Champions and coverage.
11. Show Recognition, leaderboards, points, and badges.
12. Show Phishing campaigns, templates, and risk.
13. Show Team/manager reporting.
14. Show recurring Schedules.
15. Show Compliance completions and export controls.
16. End on a stable summary view.

### 15.3 Video behavior

- Viewport is 1440×900 unless presentation requirements change.
- Navigation pauses long enough for a viewer to read headings and cards.
- No password, OAuth token, cookie, API key, personal email content, or secret
  is displayed.
- The recording avoids opening rows that expose unnecessary employee data.
- The recording performs no destructive action.
- The recording does not interact with feedback widgets.
- A failed assertion marks the video run failed even if a partial video exists.
- Final video is retained as WebM and attached to the Playwright report.

### 15.4 Video success criteria

- Continuous learner-to-admin story is captured.
- All required views load.
- There is no generic error panel.
- No authentication redirect interrupts the tour.
- The video file exists and is non-empty.
- The report identifies the exact environment and run time.

## 16. Automation architecture requirements

### 16.1 Test lanes

#### Public smoke lane

- Requires no stored login.
- Tests health, SSO config, and sign-in gate.
- Must run in CI.

#### Authenticated read-only lane

- Uses captured Google storage state.
- Tests learner and admin surfaces.
- Skips loudly when auth is absent.
- Must not report missing auth as a pass.

#### Recorded demo lane

- Uses the same captured Google session.
- Runs as one sequential test.
- Records video unconditionally.
- Uses presentation-paced delays.

#### Fixture mutation lane — future

- Disabled by default against the deployed environment.
- Requires explicitly approved fixture identities/data.
- Creates only run-owned records.
- Records created IDs for cleanup.

### 16.2 Selector policy

Preferred selectors:

1. Accessible role and name.
2. Stable product attributes such as `data-tab` and `data-ltab`.
3. Stable element IDs already acting as product contracts.
4. Text selectors for user-facing requirements.

Avoid:

- Tailwind class chains.
- DOM positions.
- Feedback-widget selectors.
- Selectors coupled to unrelated employee names.

### 16.3 Waiting policy

- Wait for a visible product marker and required API-backed content.
- Do not use long fixed waits in functional assertions.
- Short fixed waits are allowed only to pace the recorded video.
- Bound all actions and navigation.
- A spinner disappearing is insufficient if the expected content did not load.

### 16.4 Network observations

Authenticated view tests should capture:

- Unexpected first-party response status >= 400.
- Failed first-party requests.

The following may be excluded when they are not required for the view:

- Feedback-widget traffic.
- Third-party analytics.
- Optional CDN failures when the underlying product remains usable, though they
  should be noted.

### 16.5 Evidence

Each run should retain, as applicable:

- Console test result.
- `.qc/qc-run.json`.
- Playwright HTML report.
- Trace on failure.
- Screenshot on failure.
- Video for the demo lane.
- Environment URL and timestamp.
- Passed, failed, skipped, and blocked counts.

Secrets and authentication state must never be copied into evidence.

## 17. Coverage priorities

### Priority 0 — release blocker

- Site/health unavailable.
- Google login broken for valid active user.
- Unknown/inactive user admitted.
- Learner sees another user's data.
- Non-admin reaches an admin operation.
- Admin Console cannot start.
- My Training cannot load.
- Correct exam answers leak before grading.
- Generic data corruption or persistent 5xx.

### Priority 1 — high

- Major P1–P5 view unavailable.
- Assignment, grading, completion, or certificate result is wrong.
- Phishing risk score is materially wrong.
- Scheduler duplicates a cycle.
- Champion approval duplicates points.
- Compliance export is inaccessible or incorrect.
- Manager sees the wrong team.

### Priority 2 — medium

- Partial table/filter/sort issue.
- Misleading empty state.
- Inconsistent count or label with limited impact.
- Recoverable integration error has poor messaging.
- Video pacing or nonessential presentation defect.

### Priority 3 — low

- Minor copy, spacing, or cosmetic issue that does not obscure meaning.

Feedback-widget defects are outside this project's severity assessment.

## 18. Entry criteria

Before a full authenticated run:

- Target URL is confirmed.
- Public smoke passes.
- Chromium is installed in WSL.
- Google storage state exists and passes `auth:check`.
- The Google user is active in Sentinel's roster.
- The role expected by the run matches the account.
- No unapproved mutation test is enabled.

Before a fixture-mutation run:

- Test fixture policy is approved.
- Test persona is dedicated/non-human where practical.
- Exact cleanup strategy is proven.
- External notification delivery is disabled or routed to a sandbox.

## 19. Exit criteria

The read-only QC milestone is complete when:

- All P0 public scenarios in the implemented registry pass.
- Authenticated learner smoke passes.
- Authenticated admin P0–P5 view coverage passes for an admin persona.
- No Priority 0 or Priority 1 defect remains open without explicit acceptance.
- The complete video is generated and reviewable.
- The run report distinguishes blocked coverage from passed coverage.

The broader functional QC milestone is complete when dedicated personas and
safe fixtures allow P1–P5 lifecycle mutation scenarios to be implemented and
passed.

## 20. Initial automation traceability

| Requirement group | Initial lane | Initial state |
|---|---|---|
| QC-P0-001 to 003 | Public smoke | Automated |
| QC-P0-004, 008, 010 | Authenticated/read-only | Partially automated |
| QC-P0-005 to 007, 009, 011, 012 | Role/security suites | Planned; personas required |
| QC-P1 learner/admin views | Authenticated/read-only | Initial smoke automated |
| QC-P1 lifecycle mutations | Fixture mutation | Planned |
| QC-P2 admin/risk views | Authenticated/read-only | Initial smoke automated |
| QC-P2 live send | Sandbox external | Excluded by default |
| QC-P3 admin/manager views | Authenticated/read-only | Initial smoke automated |
| QC-P3 scheduler lifecycle | Fixture mutation | Planned |
| QC-P4 admin/learner views | Authenticated/read-only | Initial smoke automated |
| QC-P4 activity workflow | Fixture mutation | Planned |
| QC-P5 recognition/compliance views | Authenticated/read-only | Initial smoke automated |
| QC-P5 ledger/badge lifecycle | Fixture mutation | Planned |
| Recorded learner-to-admin tour | Recorded demo | Automated |
| Feedback widget | None | Explicitly excluded |

## 21. Open decisions

The following choices are needed before mutation and full role suites are
enabled:

1. Which dedicated accounts will represent employee, manager, Champion, and
   administrator?
2. May the deployed environment contain clearly named QC fixture courses,
   campaigns, schedules, and activity?
3. Should fixture data be retained for demos or cleaned after each run?
4. Is there a dedicated mailbox/domain for sandbox phishing delivery?
5. Which role should be used in the final stakeholder video?
6. Should the video show employee names/metrics, or should a sanitized seeded
   environment be used?
7. Which point and badge rule configuration is the approved source of truth if
   it differs from the original Notion thresholds?
8. Which browsers beyond Chromium, if any, are required?

Until these are answered, the default suite remains read-only and
non-destructive.

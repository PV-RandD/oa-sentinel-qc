# Sentinel QC automation

Black-box QC for [Sentinel](https://sentinel.openassets.to/), based on the
Security Champions Program specification and the implementation in
`../oa-sentinel`. Feedback-widget code and behavior are intentionally excluded.

## One-time setup

```powershell
npm install
npx playwright install chromium
Copy-Item e2e/.env.e2e.example e2e/.env.e2e
npm run auth:google
```

`auth:google` opens a dedicated QC browser profile. Complete Google login with
your rostered `@openassets.to` account. The resulting session is stored under
`e2e/.auth/` and is git-ignored. The harness never reads or modifies your
personal Chrome profile and never stores a Google password.

## Run QC

```powershell
npm run auth:check
npm run qc:full
```

The suite checks public availability and SSO, the learner experience, all nine
read-only admin surfaces, and then records the full learner-to-admin tour.
It deliberately does not launch phishing mail, change the roster, create or
delete campaigns/schedules, submit exams, or interact with feedback widgets.

## Record only the presentation video

```powershell
npm run demo:record
```

The retained `sentinel-complete-qc.webm` is written beneath
`test-results/`. Open `playwright-report/index.html` with `npm run report` to
view the run and its attached recording. Set `DEMO_STEP_PAUSE_MS` in
`e2e/.env.e2e` to make the tour faster or slower.

If Google access is rejected, the account is either outside
`@openassets.to` or is not active in Sentinel's roster. Ask a Sentinel admin to
correct the roster, then rerun `npm run auth:google`.

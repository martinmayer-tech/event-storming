# Verification Report - 0000166-account-page

## Started

- Every Vitest suite, lint, and the type checks ran on the tree. The sync-server suite ran against a PostgreSQL 16 container of the agent's own on port 55432 and a Keycloak 26.4 container on port 58080.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent left it alone.
- `account.spec.ts`, `team.spec.ts`, `home.spec.ts`, `a11y.spec.ts`, and `access.spec.ts` ran in Chromium against the agent's own stack. One `sign-in-theme.spec.ts` case failed there on a style sheet check that this change doesn't touch. CI runs every spec in three browsers against the standard ports.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: the page shows the account | Vitest and Playwright | verified | account-page.test.tsx reads every field and finds no role control. account.spec.ts reads carol's details and **Member** |
| REQ-001 AC-2: a person outside the team | Vitest | verified | account-page.test.tsx shows the sign-in's name, username, and email, read-only, for 403, 503, and a failed load |
| REQ-002 AC-1: names change at once | Vitest and Playwright | verified | account.test.ts and account-page.test.tsx. account.spec.ts renames carol and back across a reload |
| REQ-002 AC-2: no own role, bad input | Vitest | verified | account.test.ts sends a role as every role and nine bad bodies. Nothing changes |
| REQ-002 AC-3: the email waits for its link | Vitest, Keycloak, and Playwright | verified | account.test.ts confirms and finds the address verified. team-keycloak.test.ts does the same in a real Keycloak. account.spec.ts shows the notice after a reload |
| REQ-002 AC-4: the old address and an Owner's wait | Vitest | verified | account.test.ts blocks a Member's change from the old address. An Owner's confirmed change waits three days |
| REQ-002 AC-5: expired, replaced, and taken | Vitest | verified | account.test.ts and team-email-change.test.ts on memory and PostgreSQL |
| REQ-003 AC-1 and AC-2: change password | Vitest and Playwright | verified | account-page.test.tsx runs the action through the identity client. account.spec.ts reaches **Set your password** and comes back |
| REQ-003 AC-3: authentication | Vitest | verified | account.test.ts gets 401, 403 `human-only`, 403 `origin`, and 403 `not-in-team` |
| REQ-004 AC-1 and AC-2: the way in | Vitest and Playwright | verified | account-page.test.tsx and account.spec.ts follow **Your account** and the confirm page |
| REQ-004 AC-3: WCAG 2.2 AA | axe-core | verified | account.spec.ts scans the page, the page with the notice, and the confirm page |

## Tests

| Suite | Passed | Skipped |
|-------|--------|---------|
| sync-server, with PostgreSQL and Keycloak | 558 | 4, the Mailpit cases and one skip by design |
| canvas-web | 510 | 0 |
| e2e vitest | 158 | 0 |

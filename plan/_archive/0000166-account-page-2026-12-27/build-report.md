# Build report - 0000166-account-page

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 9 | 568 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 9 | 579 | 0 |
| P3 Validate and Accept | 0 | primary | 5 | 319 | 0 |
| P4 Ship | 0 | primary | 0 | 13 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000166-account-page

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 3.
- Two email change tests compared the pending change with `toEqual`. They now hold the new `needsConfirm` field.
- The coverage guard found no rows for three new test files. Each component's coverage doc now lists them.
- The security pass found that a Member's own email change sent no notice to the old address. The old address now gets a block link for every own change.
- Stops: none.
- Inherited failures: none.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent left it alone.
- The agent ran PostgreSQL 16 on port 55432 and Keycloak 26.4 on port 58080 in its own containers, and removed them at the end.
- Playwright ran in Chromium only, because Firefox and WebKit aren't installed here. CI runs all three browsers.
- One `sign-in-theme.spec.ts` case failed on the agent's own Keycloak, on a style sheet check that this change doesn't touch.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 3 | 0 |

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 3 | 0 |

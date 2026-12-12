# Build report - 0000046-sign-out-failure

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 35 | 0 |
| P1 Plan | 0 | primary | 0 | 53 | 0 |
| P2 Implement | 0 | primary | 5 | 340 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 149 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000046-sign-out-failure

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while Playwright ran. U1 and U2 ran in sequence, because the docs describe the code.
- **Self-corrections:** 1. The new tests lacked `cleanup` and used matchers the suite lacks. Reading the test file setup first would have avoided it.
- **Improvement suggestions:**
  - P0: start the baseline with `TEST_DATABASE_URL` set. Without it, 63 tests skip.
  - P3: run `open 3` before the first P3 report.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1), the test setup.
- **Inherited failures:**
  - `src/sync-server/test/events.test.ts`, the 1-second token expiry test. It failed once. Roadmap row 0000049 covers it.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-001) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 1 | 1 |
| content | inline | 1 | 0 |

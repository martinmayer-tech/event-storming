# Build report - 0000049-event-stream-expiry-test

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 35 | 0 |
| P1 Plan | 0 | primary | 0 | 49 | 0 |
| P2 Implement | 0 | primary | 6 | 384 | 0 |
| P3 Validate and Accept | 0 | primary | 7 | 455 | 0 |
| P4 Ship | 0 | primary | 0 | 14 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000049-event-stream-expiry-test

## Agent assessment

- **Parallelism:** Playwright ran in the background while the expiry test ran 10 times. That load may have exposed the chat spec race.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P1: decide the version from the files a change touches. A test-only change needs no component bump.
  - P3: keep repeated test loops apart from the Playwright run, unless the run wants the load.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:**
  - `src/e2e/tests/chat.spec.ts:125` failed once in four Playwright runs. Roadmap row 0000051 covers it.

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
| code | inline | 1 | 0 |
| content | inline | 1 | 0 |

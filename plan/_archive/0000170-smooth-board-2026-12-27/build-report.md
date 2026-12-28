# Build report - 0000170-smooth-board

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 20 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 10 | 644 | 0 |
| P3 Validate and Accept | 0 | primary | 1 | 108 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000170-smooth-board

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 2.
- The perf scenario signed in with the Stickies panel open, so every phase drew 2,000 list rows. It now opens the panel in its own phase.
- The memoised rows made the panel open slower at first. Rows out of view now skip layout and paint.
- Stops: none.
- Inherited failures: `access.spec.ts` waited a minute for a toggle that a refusal removed. The shared helper now gives up after 5 seconds.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent stopped nothing in it and started no container.
- Playwright ran in Chromium only, because Firefox and WebKit aren't installed here. CI runs all three browsers.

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
| code | inline | 4 | 0 |

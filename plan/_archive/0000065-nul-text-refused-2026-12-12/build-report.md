# Build report - 0000065-nul-text-refused

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 106 | 0 |
| P1 Plan | 0 | primary | 1 | 78 | 0 |
| P2 Implement | 0 | primary | 6 | 382 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 112 | 0 |
| P4 Ship | 0 | primary | 0 | 13 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000065-nul-text-refused

## Agent assessment

- **Parallelism:** U1 and U2 shared a batch but ran one after the other inline. The docs pass subagent ran while the Playwright suite ran.
- **Self-corrections:** 3.
  - A `git add` with a shell variable hit the hook. Avoidable: write literal paths.
  - A `git checkout` for the old-code check reverted an uncommitted test edit. Avoidable: commit the tests before any old-code check.
  - A build-log line ran past 25 words. Avoidable: count before logging.
- **Improvement suggestions:**
  - P0: probe each claim of a hunt report on its real client path before the design.
  - P2: commit each test before checking it against old code.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:** none.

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
| code | inline | 2 | 0 |
| content | inline | 1 | 0 |

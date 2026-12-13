# Build report - 0000093-progress-length-unit

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 21 | 0 |
| P1 Plan | 0 | primary | 0 | 38 | 0 |
| P2 Implement | 0 | primary | 4 | 284 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 93 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000093-progress-length-unit

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - Local progress tests ran while the baseline used the same test database, and one baseline test failed. Avoidable: run no database test during a clean-clone run.
  - A registry cite made a sentence 26 words long. Avoidable: count the sentence before the commit.
- **Improvement suggestions:**
  - P2: wait for the baseline before any local database test.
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
| code | inline | 1 | 0 |

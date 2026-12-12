# Build report - 0000035-tutorial-progress-rate-limit

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 58 | 0 |
| P1 Plan | 0 | primary | 0 | 52 | 0 |
| P2 Implement | 0 | primary | 7 | 475 | 0 |
| P3 Validate and Accept | 0 | primary | 2 | 173 | 0 |
| P4 Ship | 0 | primary | 0 | 9 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000035-tutorial-progress-rate-limit

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. U1 and U2 shared batch 1 in the plan but ran in sequence inline, because each took under 3 minutes.
- **Self-corrections:** 1. The limiter sweep read an array element that the strict type check calls possibly undefined. Avoidable with a guard from the start.
- **Improvement suggestions:**
  - P1: a P3 browser check needs a scratch path in Component Paths. The light design template could name one.
  - P2: the canvas-web coverage table had drifted by 63 tests. A docs test could compare its total with the suite.
  - P3: the docs edit pass caught a false rate claim in the ADR. A sliding window allows bursts, and ADRs should say so.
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

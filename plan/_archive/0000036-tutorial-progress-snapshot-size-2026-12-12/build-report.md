# Build report - 0000036-tutorial-progress-snapshot-size

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 77 | 0 |
| P1 Plan | 0 | primary | 1 | 62 | 0 |
| P2 Implement | 0 | primary | 6 | 365 | 0 |
| P3 Validate and Accept | 0 | primary | 5 | 325 | 0 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000036-tutorial-progress-snapshot-size

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. U1 to U3 ran in sequence, because each builds on the one before.
- **Self-corrections:** 1. The pull merge destructured a field only to drop it, and lint refused the unused name. Avoidable.
- **Improvement suggestions:**
  - P2: the RED panel test also caught a false "Step complete" announcement on a closed panel. Tests that assert on the live region find such bugs early.
  - P3: a scratch import fixture used a string `createdAt`. Reusing `exportCanvas` from `board-model` would avoid such slips.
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

# Build report - 0000125-facilitator-usability-kit

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 66 | 0 |
| P1 Plan | 0 | primary | 1 | 70 | 0 |
| P2 Implement | 0 | primary | 9 | 576 | 0 |
| P3 Validate and Accept | 0 | primary | 1 | 71 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000125-facilitator-usability-kit

## Parallelism

- Not applied. Each phase ran inline with no subagent. U1 and U2 ran in order, as the plan set.

## Self-corrections

- 1. The coverage doc Unit row missed the 3 new tests. Avoidable: update the Unit row with the file table.

## Improvement suggestions

- P0: the clean-clone baseline needs `pnpm install` in the clone. It exited 1 with no `node_modules`.
- P2: check the living-doc word limits before the edit. Four docs sat within 10 words of their limit.

## Stops and rework

- Stops: none.
- Rework: REQ-001 (U2): the coverage doc Unit row missed the 3 new tests.

## Inherited failures

- Inherited failures: none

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
| content | inline | 2 | 1 |

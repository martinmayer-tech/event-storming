# Build report - 0000029-tutorial-proximity

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 52 | 0 |
| P1 Plan | 0 | primary | 0 | 45 | 0 |
| P2 Implement | 0 | primary | 7 | 449 | 0 |
| P3 Validate and Accept | 1 | primary | 3 | 213 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000029-tutorial-proximity

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. Batch 3 planned U3 and U4 together, but the build log shows them run in sequence. U1 and U2 ran in sequence, because U2 uses the U1 event names.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P1: the plan put `test.use({ launchOptions })` inside a describe group. Playwright allows it only at file level. The test impact scan should note worker options.
  - P2: a bulk edit of step counts changed one expectation that should have moved to a different step. Count edits should go line by line.
  - P2: the 0000028 run missed two props in the interface contract. The living docs unit should diff each public prop against the contract.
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
| code | inline | 3 | 0 |
| content | inline | 1 | 0 |

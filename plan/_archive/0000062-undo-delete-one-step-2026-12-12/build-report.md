# Build report - 0000062-undo-delete-one-step

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 113 | 0 |
| P1 Plan | 0 | primary | 0 | 47 | 0 |
| P2 Implement | 0 | primary | 4 | 280 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 147 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000062-undo-delete-one-step

## Agent assessment

- **Parallelism:** the docs pass subagent ran in the background while the agent wrote the P3 reports.
- **Self-corrections:** 1.
  - The first contract line named the sticky that came back by import, not the restored one. The docs pass caught it. Avoidable: word the contract from the test's assertions.
- **Improvement suggestions:**
  - P0: run a scratch probe from the scratchpad, since the design hook blocks repo paths before P0 ends.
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
| content | inline | 1 | 0 |

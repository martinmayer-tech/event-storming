# Build report - 0000129-backlog-id-counter-check

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 26 | 0 |
| P1 Plan | 0 | primary | 0 | 38 | 0 |
| P2 Implement | 0 | primary | 5 | 336 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 3 | 0 |
| P4 Ship | 0 | primary | 0 | 8 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000129-backlog-id-counter-check

## Agent assessment

- Parallelism: none. The baseline ran in the background during P0 to P2.
- Self-corrections: 0.
- Improvement, P3: the agent wrote two P3 reports before the P3 block opened, then moved them after it. A hook could refuse a P3 report while P2 is open.
- Stops: none.
- Inherited failures: none.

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
| content | inline | 2 | 0 |

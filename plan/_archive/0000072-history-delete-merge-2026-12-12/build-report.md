# Build report - 0000072-history-delete-merge

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 34 | 0 |
| P1 Plan | 0 | primary | 0 | 32 | 0 |
| P2 Implement | 0 | primary | 5 | 354 | 0 |
| P3 Validate and Accept | 1 | primary | 3 | 186 | 0 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000072-history-delete-merge

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The docs pass subagent ran while the agent wrote the P3 reports.
- **Self-corrections:** 1.
  - One contract sentence reached 32 words, and the prose hook refused the commit. Avoidable: count words before a doc edit.
- **Improvement suggestions:**
  - P2: state a merge rule in the docs as the condition the code checks, as the docs pass did.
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

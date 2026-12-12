# Build report - 0000032-tutorial-progress-sync

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 181 | 0 |
| P1 Plan | 0 | primary | 1 | 117 | 0 |
| P2 Implement | 0 | primary | 12 | 730 | 0 |
| P3 Validate and Accept | 0 | primary | 4 | 296 | 0 |
| P4 Ship | 0 | primary | 0 | 9 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000032-tutorial-progress-sync

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. U1 to U4 ran in sequence, since each reads the one before. Batch 4 planned U4 and U5 together, but the build log shows them run in sequence.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P0: the design named 413 for an oversized body without reading `readJsonBody`, which answers 400. Read the shared body reader before naming a status.
  - P1: the test impact scan missed `src/sync-server/test/pg.ts`, which drops every table. A new table should trigger a grep for `drop table`.
  - P2: the U4 browser test ran only after U3 landed, so no run saw its RED. Write the browser test before the client unit.
  - P3: the verification script clicked the user name and left the page. Read the user menu before scripting a sign-out.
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
| code | inline | 4 | 0 |
| content | inline | 1 | 0 |

# Build report - 0000038-storage-error-codes

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 57 | 0 |
| P1 Plan | 0 | primary | 0 | 57 | 0 |
| P2 Implement | 0 | primary | 6 | 392 | 0 |
| P3 Validate and Accept | 0 | primary | 2 | 137 | 0 |
| P4 Ship | 0 | primary | 0 | 8 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000038-storage-error-codes

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. U1 and U2 ran in sequence, because the docs describe the code.
- **Self-corrections:** 1. The new test passed `null` as the history cursor, and the typecheck refused it. Avoidable by reading the `page` signature first.
- **Improvement suggestions:**
  - P2: `docs/decisions-index.md` grows by one row per ADR against a fixed 400-word limit. A later row should raise or drop that limit, since a full index can't stay under it.
  - P3: renaming a table in a scratch database gave a real pg failure without stopping the shared PostgreSQL.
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

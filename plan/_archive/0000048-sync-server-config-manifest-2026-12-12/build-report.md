# Build report - 0000048-sync-server-config-manifest

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 41 | 0 |
| P1 Plan | 0 | primary | 0 | 38 | 0 |
| P2 Implement | 0 | primary | 6 | 380 | 0 |
| P3 Validate and Accept | 0 | primary | 1 | 118 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000048-sync-server-config-manifest

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while Playwright ran. U1 and U2 ran in sequence, because the docs describe the code.
- **Self-corrections:** 1. The guard test first read the paragraph after the contract table. A check of the parsed list before the assertion would have caught it.
- **Improvement suggestions:**
  - P2: write the docs ship check probe with a scratch branch rather than a temporary commit.
  - P3: the docs pass found the manifest overstated which settings exit 1. Compare each manifest claim with the code before the commit.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1), the table parse in the guard test.
- **Inherited failures:** none.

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
| code | inline | 1 | 1 |
| content | inline | 1 | 0 |

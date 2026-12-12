# Build report - 0000031-tutorial-reload-events

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 70 | 0 |
| P1 Plan | 0 | primary | 1 | 68 | 0 |
| P2 Implement | 0 | primary | 7 | 428 | 0 |
| P3 Validate and Accept | 1 | primary | 6 | 404 | 0 |
| P4 Ship | 0 | primary | 0 | 8 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000031-tutorial-reload-events

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. U1 and U2 ran in sequence, because U2 reads the U1 record type. Batch 3 planned U3 and U4 together, but the build log shows them run in sequence.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P1: the test impact scan grepped two test files for progress literals and missed `history-panel.test.tsx`. The scan should grep every test file for the changed type name.
  - P2: the ship docs check reads committed changes only, so it reported the decisions index as not updated until the commit. Run it after the docs commit.
  - P4: the system docs sit at their word limits. Each run now trims old text to add a new fact.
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

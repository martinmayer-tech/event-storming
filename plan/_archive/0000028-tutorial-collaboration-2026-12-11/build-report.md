# Build report - 0000028-tutorial-collaboration

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 113 | 0 |
| P1 Plan | 0 | primary | 1 | 87 | 0 |
| P2 Implement | 0 | primary | 8 | 483 | 0 |
| P3 Validate and Accept | 1 | primary | 5 | 307 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000028-tutorial-collaboration

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. Batch 4 planned U4 and U5 together, but the build log shows them run in sequence. U1 to U3 ran in sequence, because each uses the types of the one before.
- **Self-corrections:** 0. The U2 test first expected step 18, which was a wrong number in the test, fixed before GREEN.
- **Improvement suggestions:**
  - P2: the browser spec passed at its first run again, so RED came from a mutation check.
  - P3: the docs edit pass reverted a living docs change that the ship check needs. The pass brief should name the files the ship check requires to differ from `main`.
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

# Build report - 0000027-tutorial-eventstorming

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 64 | 0 |
| P1 Plan | 0 | primary | 1 | 87 | 0 |
| P2 Implement | 0 | primary | 6 | 419 | 0 |
| P3 Validate and Accept | 1 | primary | 4 | 240 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000027-tutorial-eventstorming

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. Batch 4 planned U4 and U5 together, but the build log shows them run in sequence. U1 to U3 ran in sequence, because each imports the types of the one before.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P2: the browser spec passed at its first run again, so RED came from mutation checks. A browser spec should land before the panel unit it covers.
  - P3: the 25-word sentence limit in `docs/architecture-overview.md` took three tries on the `canvas-web` row. The living docs unit should check that row in P2.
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

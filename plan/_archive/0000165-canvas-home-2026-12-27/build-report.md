# Build report - 0000165-canvas-home

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 220 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 15 | 936 | 0 |
| P3 Validate and Accept | 0 | primary | 7 | 460 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000165-canvas-home

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 3.
- storage.test.ts listed the migrations by name, so the new migration failed it. The lists now hold `008_canvas_summaries`.
- The coverage guard found no rows for four new test files. Each component's coverage doc now lists them.
- A card split the phase from its change time across two lines. The two now wrap together.
- Stops: none.
- Inherited failures: none.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent ran no Playwright spec locally and left that stack alone. CI runs the specs.
- The agent ran PostgreSQL 16 in its own container on port 55432 and removed it at the end.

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

# Build report - 0000121-coturn-certificate-renewal

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 90 | 0 |
| P1 Plan | 0 | primary | 0 | 37 | 0 |
| P2 Implement | 0 | primary | 5 | 328 | 0 |
| P3 Validate and Accept | 0 | primary | 2 | 125 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000121-coturn-certificate-renewal

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline and the live probe ran during P2.
- **Self-corrections:** 1.
  - The design paths left out `README.md`, and a hook blocked the edit. Avoidable: list every doc path at P0.
- **Improvement suggestions:**
  - P0: check each gap against shipped roadmap rows before the agent adds a row.
  - P2: pass `TEST_DATABASE_URL` to the clean-clone baseline, so it runs the database tests.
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

# Build report - 0000019-sticky-body-cap

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 36 | 0 |
| P1 Plan | 0 | primary | 0 | 12 | 0 |
| P2 Implement | 0 | primary | 10 | 615 | 0 |
| P3 Validate and Accept | 0 | primary | 3 | 203 | 0 |
| P4 Ship | 0 | primary | 0 | 3 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000019-sticky-body-cap

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while the clean-clone suite ran. P2 ran its units in sequence, because the docs described the code change.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P3: keep the Python escaped-JSON client as a test fixture, so a later cap change can rerun it.
- **Stops:** none. No `Rework:` line.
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

# Build report - 0000021-branch-reset-push

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 72 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 167 | 10038 | 0 |
| P3 Validate and Accept | 0 | primary | 6 | 414 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000021-branch-reset-push

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while the clean-clone suite ran. P2 ran its units in sequence.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P0: run the pack suite in the baseline whenever a row touches `ravintio-north-star/`, so a CI-only failure shows before P2.
  - Environment: start `dockerd` with `setsid`, so a worker restart does not stop the test database.
- **Stops:** 1.
  - North-star conflict in P2: the pack suite would fail in CI on 5 inherited tests, and ADR-0005 (human) ruled out editing them. The human chose to fix them here.
- **Inherited failures:** the 5 pack tests above. This run fixed them.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 1 | 1 | ok |
| Mid-pipeline design changes | 1 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 1 | 0 |
| content | inline | 1 | 0 |

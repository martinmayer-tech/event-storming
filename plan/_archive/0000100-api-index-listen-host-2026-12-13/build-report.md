# Build report - 0000100-api-index-listen-host

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 34 | 0 |
| P1 Plan | 0 | primary | 0 | 28 | 0 |
| P2 Implement | 0 | primary | 5 | 330 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 119 | 0 |
| P4 Ship | 0 | primary | 0 | 1 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000100-api-index-listen-host

## Agent assessment

- **Parallelism:** one test unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent and hunt pass 10 ran while Playwright ran.
- **Self-corrections:** 1.
  - The guard failed typecheck on an optional regex group. Avoidable: give each match group a fallback.
- **Improvement suggestions:**
  - P2: run the e2e typecheck with the repo guards.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1), the guard failed typecheck on an optional match group.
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
| code | inline | 1 | 0 |
| content | inline | 1 | 0 |
| unclassified | unclassified | 0 | 1 |

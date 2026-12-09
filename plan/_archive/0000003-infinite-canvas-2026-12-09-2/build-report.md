# Build report - 0000003-infinite-canvas

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 14 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 1 | 60 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 0 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000003-infinite-canvas

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 14 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 1 | 60 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 0 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.
- The P3 time excludes the CI wait of about 5 minutes.

## Agent assessment

- **Parallelism:** none. The light run held one config unit.
- **Self-corrections:** 1. The first baseline came from the session, not the CI runner.
- **Improvement suggestions:** P2: record a CI baseline from a CI run before the gate goes live. A session baseline does not match the runner.
- **Stops:** none.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | about 300 | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| config | inline | 1 | 1 |

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-005) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| config | inline | 1 | 0 |
| unclassified | unclassified | 0 | 1 |

# Build report - 0000004-persistence-export

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 1 | primary | 2 | 162 | 1 |
| P1 Plan | 3 | primary | 2 | 170 | 1 |
| P2 Implement | 5 | primary | 9 | 552 | 3 |
| P3 Validate and Accept | 3 | primary | 8 | 539 | 1 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000004-persistence-export

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 1 | primary | 3 | 162 | 1 |
| P1 Plan | 3 | primary | 3 | 170 | 1 |
| P2 Implement | 5 | primary | 9 | 552 | 3 |
| P3 Validate and Accept | 3 | primary | 9 | 539 | 1 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

## Agent assessment

- **Parallelism:**
  - P0 ran a PostgreSQL spike agent while the agent wrote discovery.
  - P1 ran three writers in parallel.
  - P2 ran U1 and U2 together, then started U3 as soon as U1 ended. U5 and U6 ran together.
  - P3 ran verification, the security review, and the docs edit pass in parallel.
- **Self-corrections:** 2.
  - S-001 import batches. It was avoidable: the plan knew the 1 MiB cap and the 10,000-sticky limit, but no unit checked them together.
  - The REQ-001 AC-3 event name. It was avoidable: the requirement writer read a different event name than the design.
- **Improvement suggestions:**
  - P1: check every new size limit against existing transport caps, and add a criterion that crosses both.
  - P2: give each track the design's log event names verbatim.
- **Stops:** none. One `Rework:` line: REQ-004 (U1), one import transaction exceeded the server message cap.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-004) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | primary | 3 | 1 |
| config | inline | 1 | 0 |
| docs | primary | 1 | 0 |
| test | primary | 1 | 0 |

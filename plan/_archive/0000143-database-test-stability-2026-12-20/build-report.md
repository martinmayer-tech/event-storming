# Build report - 0000143-database-test-stability

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 7 | 474 | 0 |
| P1 Plan | 0 | primary | 0 | 11 | 0 |
| P2 Implement | 0 | primary | 27 | 1646 | 0 |
| P3 Validate and Accept | 0 | primary | 306 | 18415 | 0 |
| P4 Ship | 0 | primary | 0 | 36 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000143-database-test-stability

## Agent assessment

- Parallelism: none. One subagent ran the docs edit pass.
- Self-corrections: 3. Each one moved a short wait in a test to the 20 s limit.
- Stops: none.
- Inherited failures: none.
- The P3 wall clock includes an idle gap of about 5 hours, from the end of the reports until the human's next message.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 3 (REQ-001) | 2 | breach |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 1. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| content | inline | 2 | 3 |

# Build report - 0000025-proximity-voice

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 2 | 139 | 0 |
| P1 Plan | 0 | primary | 3 | 234 | 0 |
| P2 Implement | 0 | primary | 26 | 1574 | 0 |
| P3 Validate and Accept | 0 | primary | 7 | 433 | 0 |
| P4 Ship | 0 | primary | 0 | 13 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000025-proximity-voice

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. P2 ran its 7 units in sequence, because each unit built on the voice messages of the one before.
- **Self-corrections:** 1. The P3 security review found that the page answered an offer from any peer in voice. The fix was avoidable with a unit test for a far offer in U5.
- **Improvement suggestions:**
  - P1: the risk register should list each way a peer can open a link, not only the offer rule.
  - P2: the living docs unit should read the word limits first. Two system docs needed trims that dropped older detail.
  - P3: a CI job with coturn would let the browser spec cover the relay path as well as host candidates.
- **Stops and rework:**
  - Stops: none.
  - `Rework: REQ-004 (U5)`: the page answered an offer from any roster peer. Avoidable with a far-offer test in the unit.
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
| code | inline | 6 | 1 |
| content | inline | 1 | 0 |

# Build report - 0000067-nudge-clamped-position

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 40 | 0 |
| P1 Plan | 0 | primary | 0 | 40 | 0 |
| P2 Implement | 0 | primary | 5 | 337 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 117 | 0 |
| P4 Ship | 0 | primary | 0 | 6 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000067-nudge-clamped-position

## Agent assessment

- **Parallelism:** one code unit and one docs unit ran in order. The docs pass subagent ran while the Playwright suite ran.
- **Self-corrections:** 2.
  - A word-neutral edit to `dependency-graph.md` broke a sentence. Avoidable: cut an article where the grammar allows it.
  - The contract kept a line that said each nudge writes both axes. Avoidable: grep the contract for each changed call before the docs unit.
- **Improvement suggestions:**
  - P2: grep the contracts for the behaviour a unit changes, not only for its feature id.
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

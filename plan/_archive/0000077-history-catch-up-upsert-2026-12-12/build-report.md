# Build report - 0000077-history-catch-up-upsert

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 24 | 0 |
| P1 Plan | 0 | primary | 1 | 96 | 0 |
| P2 Implement | 0 | primary | 4 | 287 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 127 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000077-history-catch-up-upsert

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - The new test used the action "edit", which `HistoryAction` lacks. Avoidable: read the type before writing fixtures.
  - The first Playwright run started from `src/e2e`, which has no `test:e2e` script. Avoidable: run it from the repo root.
- **Improvement suggestions:**
  - P1: cite an ADR only after reading its decision. The design cited ADR-0028 for the merge window, which ADR-0023 sets.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1): the test fixture used an action name outside `HistoryAction`.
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
| code | inline | 1 | 1 |
| content | inline | 1 | 0 |

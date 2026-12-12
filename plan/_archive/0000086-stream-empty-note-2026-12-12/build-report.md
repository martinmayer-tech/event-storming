# Build report - 0000086-stream-empty-note

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 33 | 0 |
| P1 Plan | 0 | primary | 0 | 43 | 0 |
| P2 Implement | 0 | primary | 5 | 327 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 107 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000086-stream-empty-note

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 3.
  - The prose check read a lower-case "board-model" as a sentence join and counted 26 words. Avoidable: start a sentence with a capital word.
  - Typecheck refused two casts in the new test. Avoidable: run typecheck with the affected tests.
  - The ship check flagged `docs/api-index.md` after the event code changed. Avoidable: check the manifest triggers before the docs commit.
- **Improvement suggestions:**
  - P2: run `pnpm -s typecheck` with the affected tests in each cycle.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1): the agent read the message fields directly in the test.
  - Rework: REQ-001 (U2): the agent cited ADR-0102 on the events route.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 2 (REQ-001) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 1 | 0 |
| content | inline | 1 | 1 |
| unclassified | unclassified | 0 | 1 |

# Build report - 0000051-chat-spec-position-race

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 109 | 0 |
| P1 Plan | 0 | primary | 0 | 48 | 0 |
| P2 Implement | 0 | primary | 7 | 472 | 0 |
| P3 Validate and Accept | 0 | primary | 3 | 220 | 0 |
| P4 Ship | 0 | primary | 0 | 13 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000051-chat-spec-position-race

## Agent assessment

- **Parallelism:** the docs pass subagent ran in the background while the agent wrote the P3 reports.
- **Self-corrections:** 2.
  - The first Playwright call ran from `src/e2e`, where no `test:e2e` script exists. Avoidable: run it from the repo root.
  - The security report cited the wrong spec lines. Avoidable: cite lines from a grep, not from memory.
- **Improvement suggestions:**
  - P0: check where a filter runs before a roadmap row names the cause.
  - P2: a CPU throttle slows the scene and the keys alike. A held network chunk reproduces a start race.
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

# Build report - 0000059-canvas-web-coverage-counts

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 5 | 327 | 0 |
| P1 Plan | 0 | primary | 0 | 54 | 0 |
| P2 Implement | 0 | primary | 7 | 477 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 124 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000059-canvas-web-coverage-counts

## Agent assessment

- **Parallelism:** the docs pass subagent ran in the background during the Playwright run.
- **Self-corrections:** 3.
  - The guard's file match needed a check for undefined before the typecheck passed. Avoidable: run `tsc` before the first commit.
  - The overview and graph edits ran over their word limits. Avoidable: run `docs-check check` after each living docs edit.
  - The first baseline shared the test database with a count run, and one sync-server case failed. Avoidable: never run a database suite while the baseline runs.
- **Improvement suggestions:**
  - P0: count suites with the Vitest JSON reporter only after the baseline ends.
  - P3: never check out old files while a docs subagent edits the tree. The agent did so once here. A diff check confirmed the subagent's edits survived.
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
| content | inline | 2 | 0 |

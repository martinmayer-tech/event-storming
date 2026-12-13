# Build report - 0000105-sync-server-port-check

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 40 | 0 |
| P1 Plan | 0 | primary | 0 | 39 | 0 |
| P2 Implement | 0 | primary | 5 | 309 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 83 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000105-sync-server-port-check

## Agent assessment

- **Parallelism:** one test unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 1.
  - A quoted `PORT` default broke the API index host guard. Avoidable: run the repo guards after any change to `main.ts`.
- **Improvement suggestions:**
  - P2: run `src/e2e/repo/` guards inside the U1 cycle when a unit edits a file a guard reads.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1), the quoted `PORT` default broke the host guard.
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

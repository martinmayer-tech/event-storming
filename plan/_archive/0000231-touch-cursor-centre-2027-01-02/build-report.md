# Build report - 0000231-touch-cursor-centre

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 4 | 244 | 0 |
| P1 Plan | 0 | primary | 1 | 114 | 0 |
| P2 Implement | 0 | primary | 15 | 911 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 41 | 0 |
| P4 Ship | 0 | primary | 0 | 31 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000231-touch-cursor-centre

**Run speed:** fast

## Agent assessment

- Scope: one light run for bundle 1 of the twenty-second goal, rows 0000231 and 0000232, across canvas-web, board-model, and sync-server.
- Scope changes: the awareness field `firstName` became `fullName`, so the avatar tooltip can show the first and last name.
- Known limits: the centre leaves out the keyboard but not a side panel on a phone. Only Chromium runs the phone spec.
- Self-corrections: 9. The prose check refused five commits, and the docs check refused three for word limits. A `git add` with a variable met the hook.
- Stops: none.
- Inherited failures: none. Main CI on b83b1d9f passed.
- Improvement: the throwaway browser stack needs its own Keycloak, as the human's Keycloak refuses the test team secret.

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
| content | inline | 4 | 0 |

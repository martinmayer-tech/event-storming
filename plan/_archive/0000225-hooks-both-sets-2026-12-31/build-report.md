# Build report - 0000225-hooks-both-sets

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 93 | 0 |
| P1 Plan | 0 | primary | 0 | 52 | 0 |
| P2 Implement | 0 | primary | 3 | 191 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 31 | 0 |
| P4 Ship | 0 | primary | 0 | 6 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000225-hooks-both-sets

**Run speed:** fast

## Agent assessment

- Scope: one light run. The hooks in `.githooks` call the pack hooks, and a worktree config value keeps the hooks path when setup runs again.
- Scope changes: none.
- Known limits: the pack doctor flags `core.hooksPath` until upstream accepts a hooks path that calls the pack hooks.
- Self-corrections: 3. The consistency check wanted the light track marker in the design and a docs unit in the plan. The pack pre-commit refused a registry edit over the word limit, so the edit went. A stash of one path reverted the run sentinel, and a pop restored it.
- Stops: none.
- Inherited failures: none known. The full suite ran in CI only.
- Improvement: write the track marker into the design before the confirmation.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |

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
| content | inline | 2 | 0 |

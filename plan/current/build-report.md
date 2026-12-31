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

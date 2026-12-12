# Build report - 0000043-remote-delete-edit-focus

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 34 | 0 |
| P1 Plan | 0 | primary | 0 | 47 | 0 |
| P2 Implement | 0 | primary | 6 | 408 | 0 |
| P3 Validate and Accept | 0 | primary | 2 | 121 | 0 |
| P4 Ship | 0 | primary | 0 | 13 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000043-remote-delete-edit-focus

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while Playwright ran. U1 and U2 ran in sequence, because the docs describe the code.
- **Self-corrections:** 2, both avoidable.
  - The new test read the first polite live region, which belongs to the JSON controls. Copying the selector from `delete-undo.test.tsx` would have avoided it.
  - Typecheck refused an array read that may be undefined. Running typecheck before the GREEN mark would have caught it before the push.
- **Improvement suggestions:**
  - P0: one exchange line passed 25 words, so the log refused it and the agent logged it late. Check the length before logging.
  - P2: run `pnpm typecheck` with its output before marking GREEN. The silent flag hid the error text.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1) twice. The causes are the two self-corrections above.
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
| code | inline | 1 | 1 |
| content | inline | 1 | 0 |
| unclassified | unclassified | 0 | 1 |

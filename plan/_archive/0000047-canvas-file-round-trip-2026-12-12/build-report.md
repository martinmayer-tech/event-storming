# Build report - 0000047-canvas-file-round-trip

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 42 | 0 |
| P1 Plan | 0 | primary | 0 | 54 | 0 |
| P2 Implement | 0 | primary | 6 | 394 | 0 |
| P3 Validate and Accept | 0 | primary | 3 | 186 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000047-canvas-file-round-trip

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while Playwright ran. U1 and U2 ran in sequence, because the docs describe the code.
- **Self-corrections:** 1. The docs ship check found the component registry not updated. The agent marked U2 green before it read the check result, so it was avoidable.
- **Improvement suggestions:**
  - P2: read the full docs ship check output before the GREEN mark. A `tail -1` hid the breach line.
  - P3: Firefox and WebKit browsers would let the run verify downloads beyond Chromium.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2), the component registry update.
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
| code | inline | 1 | 0 |
| content | inline | 1 | 1 |

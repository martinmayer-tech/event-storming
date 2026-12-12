# Build report - 0000073-share-panel-refresh

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 42 | 0 |
| P1 Plan | 0 | primary | 0 | 46 | 0 |
| P2 Implement | 0 | primary | 5 | 324 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 139 | 0 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000073-share-panel-refresh

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 4.
  - The agent marked U2 GREEN while the ship check still named 3 living docs. A `tail` pipe hid the exit code. Avoidable: never pipe a gate through `tail` in a chain.
  - An added cite pushed an architecture sentence to 26 words. Avoidable: count words before each edit.
  - The docs pass dropped a misplaced cite, so the ship check flagged the architecture overview again. Avoidable: cite each ADR only where it changes a claim.
  - The first verification draft cited the wrong test lines. Avoidable: grep the feature id before writing cites.
- **Improvement suggestions:**
  - P2: check each gate's exit code before a GREEN mark.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2). The ship check named 3 living docs after the GREEN mark.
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

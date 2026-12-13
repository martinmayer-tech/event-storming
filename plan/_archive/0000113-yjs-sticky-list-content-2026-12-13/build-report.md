# Build report - 0000113-yjs-sticky-list-content

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 19 | 0 |
| P1 Plan | 0 | primary | 0 | 32 | 0 |
| P2 Implement | 0 | primary | 7 | 456 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 122 | 0 |
| P4 Ship | 0 | primary | 0 | 15 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000113-yjs-sticky-list-content

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - The prose hook refused a passive phrase in the design. Avoidable: the draft needed an actor before the verb.
  - The test helpers passed an item id where Yjs takes the item. Avoidable: the `Y.Item` constructor signature was in reach.
- **Improvement suggestions:**
  - P2: read the constructor signature before forging Yjs items in a test.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1), from the test helper typecheck failure.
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

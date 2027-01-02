# Build report - 0000233-board-items-model

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 4 | 295 | 0 |
| P1 Plan | 0 | primary | 3 | 218 | 0 |
| P2 Implement | 2 | primary | 42 | 2558 | 1 |
| P3 Validate and Accept | 1 | primary | 4 | 256 | 0 |
| P4 Ship | 0 | primary | 0 | 51 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000233-board-items-model

**Run speed:** fast

## Agent assessment

- Scope: bundle 2 of the twenty-second goal, rows 0000233 to 0000236, across board-model, sync-server, agent-mcp, canvas-web, and e2e.
- Parallelism: P2 ran one parallel batch. One subagent built U2 to U4 on the model, server, and MCP side. A second built U5 on the page. U1, U6, and U7 ran inline in sequence.
- Self-corrections: 2, both found by the browser spec on a phone.
  - A two-finger pan with the pen drew a stroke in Chromium. It was avoidable: a unit test of the item listener with two touches would have caught it in P2.
  - The item toolbar sat under the board header on a phone. It was avoidable with a phone check of the toolbar in the design.
- Stops: none.
- Rework: REQ-004 (U5), two fingers drew with the pen. REQ-003 (U5), the toolbar sat under the header.
- Inherited failures: none. Main CI run 53262905047 on 2762735e passed.
- Known limits: an empty free text goes away outside the undo history. The snapshot API body does not list items. Only Chromium runs the phone spec.
- Improvement for P0: name the phone layout of each new toolbar in the design.
- Improvement for P2: each touch listener gets a test with two pointers.
- Improvement for P3: install the Firefox and WebKit builds of Playwright in the throwaway stack, so local runs match CI.
- Live server: it runs 0.64.0 and refuses the `items` root. Update it with `deploy/server/update.sh` before anyone draws.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-003) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 2 | 0 |
| content | inline | 1 | 0 |
| unclassified | unclassified | 4 | 2 |

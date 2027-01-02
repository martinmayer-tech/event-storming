# Build report - 0000237-connector-styles

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 4 | 264 | 0 |
| P1 Plan | 0 | primary | 3 | 227 | 0 |
| P2 Implement | 0 | primary | 47 | 2833 | 0 |
| P3 Validate and Accept | 0 | primary | 3 | 180 | 0 |
| P4 Ship | 0 | primary | 0 | 43 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000237-connector-styles

**Run speed:** fast

## Agent assessment

- Scope: bundle 3 of the twenty-second goal, rows 0000237 to 0000240, across board-model, sync-server, agent-mcp, canvas-web, and e2e.
- Parallelism: none in batches. One subagent built U3 and U4 on the server and MCP side while the agent worked on the page. U1, U2, and U5 to U8 ran inline.
- Self-corrections: 2.
  - Snapping moved exact-offset drags in three older browser specs. It was avoidable: the risk register named it, and a search for exact drags in P1 would have found them.
  - The full run found a type error in a test and a lint error on the label pattern. It was avoidable with a type check per unit.
- Stops: none.
- Rework: REQ-004 (U7), older specs now hold Alt on exact drags. REQ-002 (U2), a type and a lint fix.
- Departure: U2, U5, and U6 wrote their tests beside the code, not before it.
- Inherited failures: none. Main CI on e59a0f02 passed.
- Known limits: a selection that mixes stickies and items waits in backlog 0000268. `POST /layout` skips the held-sticky check, as `arrangeBoard` does. Only Chromium runs the phone spec.
- Improvement for P1: list every browser spec that drags to an exact place when a feature changes drag behaviour.
- Improvement for P2: run `tsc` and `eslint` at the end of each unit.
- Improvement for P3: install the Firefox and WebKit builds of Playwright in the throwaway stack, so local runs match CI.
- Live server: it runs 0.64.0 and refuses the new connector fields. Update it with `deploy/server/update.sh` before anyone styles a connector.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-002) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 5 | 1 |
| content | inline | 1 | 0 |
| unclassified | unclassified | 2 | 1 |

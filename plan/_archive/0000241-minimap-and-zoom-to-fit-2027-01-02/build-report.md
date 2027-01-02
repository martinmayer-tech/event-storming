# Build report - 0000241-minimap-and-zoom-to-fit

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 5 | 357 | 0 |
| P1 Plan | 0 | primary | 4 | 245 | 0 |
| P2 Implement | 0 | primary | 56 | 3385 | 0 |
| P3 Validate and Accept | 0 | primary | 8 | 481 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000241-minimap-and-zoom-to-fit

**Run speed:** fast

## Agent assessment

- Scope: bundle 4 of the twenty-second goal, rows 0000241 to 0000244, across board-model, sync-server, agent-mcp, canvas-web, and e2e.
- Parallelism: none in batches. Units U1 to U8 ran inline in order. One subagent ran the P3 docs edit pass.
- Self-corrections: 4.
  - The full run found an unused constant in the search route test, which lint refused. It was avoidable with `eslint` at the end of each unit.
  - The security review found that tag names let direction controls through. It was avoidable: the connector label rule already refused them, and the tag rule could have reused it.
  - CI found the minimap over the tool rail in the connector spec. It was avoidable: P3 ran only the bundle spec, not every spec that clicks the rail.
  - CI timed the search of 20,000 stickies at 67 ms against 50 ms. It was avoidable with a margin under the bound on a fast Mac.
- Stops: one, the gate-write block on the CI fix after the archive. The agent reopened the run by supervisor decision.
- Rework: REQ-006 (U2), a lint fix in a test. REQ-005 (U1), the tag character rule. REQ-002 (U4), the minimap place. REQ-004 (U1), the search speed.
- Departure: the agent reopened the archived run for the CI fix and removed plan/current/ again after it.
- Deviation: the Find panel sat under an open side panel in the first browser run. It now sits above side panels.
- Departure: the clean clone test did not run, because pnpm is not on this Mac. CI runs the suite from a clean checkout.
- Inherited failures: none. Main CI on 039e5314 passed.
- Known limits: search reads no comments until bundle 6 adds them. Only Chromium ran the browser spec on this Mac.
- Improvement for P1: when a feature adds a text field to stored data, reuse the strictest text rule in the model.
- Improvement for P2: run `tsc` and `eslint` at the end of each unit.
- Improvement for P3: install the Firefox and WebKit builds of Playwright in the throwaway stack, so local runs match CI.
- Live server: it runs 0.64.0 and refuses tags and topics. Update it with `deploy/server/update.sh` before anyone tags an item or grows a mind map.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-005) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 7 | 2 |
| content | inline | 1 | 0 |

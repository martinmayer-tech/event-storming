# Build report - 0000245-rich-text

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 6 | 406 | 0 |
| P1 Plan | 0 | primary | 4 | 267 | 0 |
| P2 Implement | 0 | primary | 57 | 3461 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 69 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000245-rich-text

**Run speed:** fast

## Agent assessment

- Scope: bundle 5 of the twenty-second goal, rows 0000245 to 0000249, across board-model, sync-server, agent-mcp, canvas-web, and e2e.
- Parallelism: none in batches. Units U1 to U7 ran inline in order. One subagent ran the P3 docs edit pass.
- Self-corrections: 3.
  - The phone spec found the Stickies panel over the rail. It was avoidable: the older phone specs already close the panel first.
  - The full suite found stale totals in four coverage docs. It was avoidable with the coverage count guard in the living docs unit.
  - The docs edit pass reworded 27 sentences. It was partly avoidable with shorter sentences in the ADRs at P1.
- Stops: none.
- Rework: REQ-005 (U6), the phone spec. REQ-001 (U7), the coverage counts.
- Departure: the clean clone test did not run, because pnpm is not on this Mac. CI runs the suite from a clean checkout.
- Departure: the first browser run used a preview started without the stack settings, so the page policy refused Keycloak. The agent restarted the preview with them.
- Inherited failures: none.
- Known limits: only Chromium ran the browser spec on this Mac. No live run observed a redirect to a private address.
- Improvement for P1: write ADR summaries as short sentences from the start.
- Improvement for P2: run the src/e2e repo tests at the end of the living docs unit.
- Improvement for P3: keep one throwaway-stack script that passes the same settings to the build and the preview.
- Live server: it runs 0.64.0 and refuses the new item types. Update it with `deploy/server/update.sh`. Migration 014 runs at start-up. Link previews need outbound HTTPS from the sync server.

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
| code | inline | 6 | 0 |
| content | inline | 1 | 1 |
| unclassified | unclassified | 0 | 1 |

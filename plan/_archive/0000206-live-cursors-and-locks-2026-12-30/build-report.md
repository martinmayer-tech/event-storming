# Build report - 0000206-live-cursors-and-locks

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 231 | 0 |
| P1 Plan | 0 | primary | 0 | 16 | 0 |
| P2 Implement | 0 | primary | 32 | 1932 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 6 | 0 |
| P4 Ship | 0 | primary | 27 | 1638 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000206-live-cursors-and-locks

## Agent assessment

- Scope: the human added this row after bundle 3 of the twentieth goal. People see each other's cursors, outlines of the stickies others hold, and locks on those stickies. Agents get a 423 refusal that names the holder (ADR-0209).
- Scope changes: another tab of the same person never locks the first, as with the holder's own REST calls.
- Known limits: the server refuses no live Yjs update for a lock, since a refusal closes the link. Tidy up, the pivotal-event shifts, import, batches, and undo don't check locks.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 8. A pacer test read too early, and an announcement replaced the race message. A roadmap time sat in the future. The outline tag sat under the menu, and a panel kept a cursor alive. Two tabs of one person locked each other, and offline.spec.ts left a form open. Log lines ran long.
- Local Playwright: specs that call port 1234 fail on the temporary ports. Voice, tutorial, sign-in theme, account, and team specs failed on local media and Keycloak setup. CI passed every suite on three browsers on the second run.
- Screenshots: Playwright from the e2e package ran a local build on ports 1240 and 5180, with alice and bob in two browser contexts.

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
| code | inline | 4 | 0 |
| docs | inline | 1 | 0 |

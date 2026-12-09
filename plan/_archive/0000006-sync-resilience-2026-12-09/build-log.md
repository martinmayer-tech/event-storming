---
title: "Build Log - 0000006-sync-resilience"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000006-sync-resilience

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000006-sync-resilience` |
| Pipeline start | `2026-12-09T21:31:10Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-09T21:31:10Z` |
| End | `2026-12-09T21:54:31Z` |
| Wall clock | `23` |
| Wall clock (s) | `1401` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `1` |
| Notes | `none` |
- Baseline: clean clone on d006896 with the test database, 259 Vitest cases passed, 0 failed. Output /tmp/claude-0/s/254905690561/scratchpad/baseline-0000006.txt (2026-12-09T21:31:50Z)
- Backlog: 0000013 leave (row 0000007), 0000015 leave (no repeat failure) (2026-12-09T21:32:12Z)
- P0 exchange (token on reconnect): Q: how does a reconnect get a valid token? / A: canvas-web renews the token before it hands it out, and keeps the canvas mounted while it waits. The server refuses an expired token with invalid-token instead of accepting it and closing at once. [source: spike] (2026-12-09T21:53:47Z)
- P0 exchange (local store): Q: how do unsynced edits survive a reload? / A: y-indexeddb 9.0.12 behind a small module, keyed by subject and canvas, cleared on sign-out and on a forbidden refusal. Edits from a local copy need a last known editor or owner role. [source: spike, good practice] (2026-12-09T21:53:47Z)
- P0 exchange (latency gate): Q: how does CI prove 200 ms p95? / A: a Node test with 20 providers through a 50 ms per-hop proxy asserts p95 below 200 ms, in turn-taking and burst modes. [source: spike, ADR-0010] (2026-12-09T21:53:47Z)
- P0 exchange (merge rules): Q: what do users see on a conflict? / A: Yjs rules stay. A delete wins, fields merge, and the same field resolves by client id. Docs state the rules. [source: spike] (2026-12-09T21:53:47Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.6.0. No API breaks. [source: p0-start-version-bump] (2026-12-09T21:53:47Z)
- Scope Lock (happy path): Alice and Bob edit one canvas. Alice's link drops, she keeps editing, and her edits reach Bob when it returns. [source: agent] (2026-12-09T21:53:47Z)
- Scope Lock (first-run path): a first visit stores the canvas locally after the first sync. No local copy exists before that. [source: agent] (2026-12-09T21:53:47Z)
- Scope Lock (cross-session continuity): unsynced edits survive a reload and sync on the next connection. Sign-out clears every local copy. [source: agent] (2026-12-09T21:53:47Z)
- Design confirmed against the north star. Version 0.6.0. (2026-12-09T21:54:31Z)
- Complete: P0 (2026-12-09T21:54:31Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-09T21:54:31Z` |
| End | `2026-12-09T22:00:13Z` |
| Wall clock | `5` |
| Wall clock (s) | `342` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `3` |
| MCP calls | `0` |
| Parallel task batches | `1` |
| Notes | `none` |
- Version: y-indexeddb 9.0.12 latest at registry.npmjs.org (checked 2026-12-09T21:55Z) (2026-12-09T22:00:13Z)
- Audit: re-run at P1, 0 vulnerabilities in 285 dependencies (2026-12-09T22:00:13Z)
- Consistency check: clean (2026-12-09T22:00:13Z)
- Complete: P1 (2026-12-09T22:00:13Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-09T22:00:13Z` |
| End | `2026-12-09T22:28:34Z` |
| Wall clock | `28` |
| Wall clock (s) | `1701` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `8` |
| MCP calls | `0` |
| Parallel task batches | `3` |
| Notes | `none` |
- RED: U1 (2026-12-09T22:01:39Z)
- GREEN: U1 (2026-12-09T22:01:55Z)
- RED: U5 (2026-12-09T22:02:06Z)
- Tests run: REQ-001: src/sync-server/test/auth.test.ts, src/sync-server/test/sync-server.test.ts, 34 passed (sync-server suite 98 passed) (2026-12-09T22:02:20Z)
- RED: U4 (2026-12-09T22:02:28Z)
- Done: U1 (code, primary, medium, 2026-12-09T22:02:34Z)
- GREEN: U4 (2026-12-09T22:03:40Z)
- RED: U6 (2026-12-09T22:04:22Z)
- GREEN: U6 (2026-12-09T22:04:50Z)
- RED: U2 (2026-12-09T22:05:40Z)
- Tests run: REQ-004: src/board-model/test/convergence.test.ts, 100 passed (board-model suite 167 passed, 65 s wall) (2026-12-09T22:06:15Z)
- GREEN: U5 (2026-12-09T22:06:16Z)
- Done: U4 (test, primary, medium, 2026-12-09T22:06:27Z)
- Tests run: REQ-001: src/sync-server/test/offline.test.ts, 3 passed (sync-server suite 101 passed) (2026-12-09T22:06:41Z)
- Planted fault: with the U1 expiry refusal disabled, offline.test.ts stale-token test failed. Restored, 3 of 3 pass. (2026-12-09T22:07:35Z)
- Done: U6 (test, primary, medium, 2026-12-09T22:07:35Z)
- GREEN: U2 (2026-12-09T22:08:14Z)
- Tests run: REQ-001: src/canvas-web/test/link-state.test.ts, sync-link.test.ts, auth.test.tsx, canvas-page.test.tsx, 99 passed (canvas-web suite) (2026-12-09T22:08:50Z)
- Done: U2 (code, primary, high, 2026-12-09T22:09:17Z)
- Tests run: REQ-003: src/e2e/perf/scaleLatency.test.ts, 9 passed. The e2e Vitest suite: 34 passed. The ci.perf.ts REQ-003 test: 1 passed, turn p95 110.7 ms, burst p95 120.7 ms. (2026-12-09T22:10:00Z)
- Done: U5 (test, primary, medium, 2026-12-09T22:10:22Z)
- Deviation: REQ-003 sample end reads the stickies map entry, not listStickies per update, which cost burst p95 485 ms. listStickies runs after each round. (2026-12-09T22:10:26Z)
- RED: U3 (2026-12-09T22:12:35Z)
- GREEN: U3 (2026-12-09T22:12:55Z)
- Tests run: REQ-002: src/canvas-web/test/local-store.test.ts, 19 passed. canvas-web suite 15 files, 118 passed (2026-12-09T22:14:04Z)
- Done: U3 (code, primary, high, 2026-12-09T22:14:31Z)
- Deviation: U3 stores editor or viewer as the role, because the server scope has no owner. An offline load needs a still-valid stored token. ADR-0017 and REQ-002 AC-2 now say so. (2026-12-09T22:15:04Z)
- RED: U7 (2026-12-09T22:19:28Z)
- GREEN: U7 (2026-12-09T22:21:49Z)
- Tests run: REQ-001, REQ-002: src/e2e/tests/offline.spec.ts, 5 passed. With --repeat-each 3, 15 passed. Full Playwright suite 22 passed. (2026-12-09T22:23:23Z)
- Done: U7 (test, primary, medium, 2026-12-09T22:23:48Z)
- Self-correction: U8 ran without a RED mark. Nobody ran the docs checks red before U8 wrote the docs, so the RED below marks no observed failure. Avoidable. (2026-12-09T22:26:01Z)
- RED: U8 (2026-12-09T22:26:01Z)
- GREEN: U8 (2026-12-09T22:26:04Z)
- Done: U8 (docs, primary, medium, 2026-12-09T22:26:04Z)
- Tests run: full suite: 420 passed, 0 failed (2026-12-09T22:28:34Z)
- Complete: P2 (2026-12-09T22:28:34Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-09T22:28:34Z` |
| End | `2026-12-09T22:45:05Z` |
| Wall clock | `16` |
| Wall clock (s) | `991` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `3` |
| MCP calls | `0` |
| Parallel task batches | `1` |
| Notes | `none` |
- Checks: library audit ok (y-indexeddb on no avoid list), lint 0, typecheck 0, build 0, archetype gates none installed (2026-12-09T22:32:07Z)
- Tests run: clean clone with the test database: 420 Vitest cases passed, 0 failed. Baseline: no new failure (2026-12-09T22:32:07Z)
- Semantic coverage: 12 of 12 criteria map to tests that name their requirement and criterion (2026-12-09T22:32:07Z)
- Docs edit pass: 35 changed docs, 5 edits, 1 cycle, prose-check exit 0 (ebad1e7) (2026-12-09T22:32:50Z)
- RED: U3 (2026-12-09T22:43:13Z)
- GREEN: U3 (2026-12-09T22:43:34Z)
- Done: U3 (code, inline, none, 2026-12-09T22:44:10Z)
- Rework: REQ-002 (U3): sign-out now stops the session before it clears local copies, which closes security finding S-002 (2026-12-09T22:44:10Z)
- Tests run: REQ-002: src/canvas-web 119 passed, offline.spec.ts and access.spec.ts 11 passed (2026-12-09T22:44:10Z)
- Deviation: the unsynced count covers edits made since the page loaded, not edits restored from the local copy. REQ-001, ADR-0016, the glossary, and the README now say so (2026-12-09T22:44:33Z)
- Accepted: all 12 criteria verified by execution, no critical or high finding, 1 rework cycle (2026-12-09T22:45:05Z)
- Tests run: full suite: 420 passed, 0 failed in the clean clone, then canvas-web 119 and browser specs 11 after the fix (2026-12-09T22:45:05Z)
- Complete: P3 (2026-12-09T22:45:05Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-09T22:45:12Z` |
| End | `2026-12-09T23:06:51Z` |
| Wall clock | `21` |
| Wall clock (s) | `1299` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 4. U8 had no RED mark, U5 changed its sample end, U7 waited for edit controls, and P3 fixed S-002 (2026-12-09T22:45:29Z)
- Complete: P4 (2026-12-09T22:45:29Z)

- P4 closed: 2026-12-09T23:06:51Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `95` |
| Total wall clock (s) | `5741` |
| Total agents spawned | `15` |
| Total MCP calls | `0` |
| Phases using parallelism | `4` |
| Primary tier agent calls | `15` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `4` |
| Phases skipped | `none` |
- CI duration: 14s (run 48423745908, 2026-12-09T23:07:03Z)
- Merged: PR #7 (2026-12-09T23:06:51Z)

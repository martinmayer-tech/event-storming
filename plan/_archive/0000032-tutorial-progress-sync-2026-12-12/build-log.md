---
title: "Build Log - 0000032-tutorial-progress-sync"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000032-tutorial-progress-sync

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000032-tutorial-progress-sync` |
| Pipeline start | `2026-12-12T01:37:16Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-12T01:37:16Z` |
| End | `2026-12-12T01:40:17Z` |
| Wall clock | `3` |
| Wall clock (s) | `181` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: started in a clean clone with install and a local PostgreSQL 16, output in the scratchpad as baseline-0000032.txt (2026-12-12T01:39:37Z)
- Backlog: 0000034 left. It serves CI stability, not this row (2026-12-12T01:39:37Z)
- Adoption mode: standard-iterative, signal `plan/_archive/` holds 0000001 to 0000031 (2026-12-12T01:39:37Z)
- P0 exchange (what): Q: what moves to the server? / A: the version 3 progress record of ADR-0044, one per person and canvas. The browser keeps its localStorage copy as a cache. [source: ADR-0042, ADR-0044] (2026-12-12T01:39:37Z)
- P0 exchange (route): Q: which routes? / A: `GET` and `PUT /api/v1/canvases/{canvasId}/tutorial-progress`. The caller reads and writes only the record of its own subject. [source: agent] (2026-12-12T01:39:37Z)
- P0 exchange (who): Q: who may call them? / A: any member of the canvas, viewers too, since progress never changes the canvas. Agents get 403, as with voice. [source: ADR-0035, ADR-0036] (2026-12-12T01:39:37Z)
- P0 exchange (storage): Q: where does the server keep it? / A: a new table `tutorial_progress` in migration 005, keyed by canvas and subject. It adds a table and changes none, so the agent decides it under Hard Limit 3. [source: CLAUDE.md] (2026-12-12T01:39:37Z)
- P0 exchange (load): Q: how does the panel get the server record, given a synchronous store? / A: the page start fetches it beside `openCanvas` and writes it to localStorage. The panel then loads it as today. [source: agent] (2026-12-12T01:39:37Z)
- P0 exchange (conflict): Q: which record wins at page start? / A: the server record. With none on the server, the browser uploads its own record, so existing progress moves up once. [source: agent] (2026-12-12T01:39:37Z)
- P0 exchange (sign-out): Q: does sign-out delete the server record? / A: no. It clears the browser copy as ADR-0038 sets, and the server record follows the person. [source: ADR-0038, roadmap row] (2026-12-12T01:39:37Z)
- P0 exchange (size): Q: does the row fit one release? / A: yes. sync-server M 3, canvas-web M 2, e2e S 1, docs S 1. 7 of 14 points. [source: agent] (2026-12-12T01:39:37Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.23.0. The server gains routes and a table, and no stored format breaks. [source: p0-start-version-bump] (2026-12-12T01:39:37Z)
- Scope Lock (happy path): the learner reaches the history step in one browser, then opens the canvas in another browser. The panel shows the history step. [source: agent]
- Scope Lock (first-run path): a person with no record on the server and none in the browser starts at the welcome step, as today. [source: agent]
- Scope Lock (error path): a failed or slow server call leaves the browser copy in charge. A record over the size cap gets 413, and the browser keeps it locally. [source: agent]
- Scope Lock (cross-session continuity): a new browser or a sign-out and sign-in restores the step, its actions, and the heard state from the server. [source: agent]
Scope Lock complete. All four scenario paths captured.
- Design confirmed: agent (2026-12-12T01:40:17Z)
- Run speed: standard (2026-12-12T01:40:17Z)
- Complete: P0 (2026-12-12T01:40:17Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-12T01:40:17Z` |
| End | `2026-12-12T01:42:14Z` |
| Wall clock | `1` |
| Wall clock (s) | `117` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: 977 passed, 1 skipped, 0 failed in the clean clone (2026-12-12T01:41:07Z)
- Consistency check: clean (2026-12-12T01:42:14Z)
- Complete: P1 (2026-12-12T01:42:14Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-12T01:42:14Z` |
| End | `2026-12-12T01:54:24Z` |
| Wall clock | `12` |
| Wall clock (s) | `730` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-12T01:42:37Z)
- GREEN: U1 (2026-12-12T01:43:24Z)
- Done: U1 (code, inline, none, 2026-12-12T01:43:24Z)
- Tests run: REQ-002: src/sync-server/test/tutorial-progress-store.test.ts, storage.test.ts, history-store.test.ts (2026-12-12T01:43:24Z)
- Deviation: U1 also edits src/sync-server/test/pg.ts, so the database reset drops tutorial_progress before canvases (2026-12-12T01:43:24Z)
- RED: U2 (2026-12-12T01:44:00Z)
- GREEN: U2 (2026-12-12T01:44:46Z)
- Done: U2 (code, inline, none, 2026-12-12T01:44:46Z)
- Tests run: REQ-002: src/sync-server/test/tutorial-progress-api.test.ts, canvas-api.test.ts, agent-mcp docs.test.ts (2026-12-12T01:44:46Z)
- Deviation: an oversized body gets 400 body-too-large, as every other route answers, not 413. The plan, ADR-0045, and REQ-002 now say 400. (2026-12-12T01:44:46Z)
- RED: U3 (2026-12-12T01:45:41Z)
- GREEN: U3 (2026-12-12T01:46:28Z)
- Done: U3 (code, inline, none, 2026-12-12T01:46:28Z)
- Tests run: REQ-001, REQ-003: src/canvas-web/test/tutorial-progress-sync.test.ts, tutorial-progress.test.ts (2026-12-12T01:46:28Z)
- RED: U4 (2026-12-12T01:46:41Z)
- GREEN: U4 (2026-12-12T01:48:18Z)
- Done: U4 (code, inline, none, 2026-12-12T01:48:18Z)
- Tests run: REQ-001: src/e2e/tests/tutorial.spec.ts, with the whole Playwright suite at 40 passed. The U4 test ran after U3 landed, so no run observed its RED. (2026-12-12T01:48:18Z)
- RED: U5 (2026-12-12T01:48:21Z)
- GREEN: U5 (2026-12-12T01:50:39Z)
- Done: U5 (content, inline, none, 2026-12-12T01:50:39Z)
- Tests run: full suite: 1007 passed, 0 failed, 1 skipped in the clean clone (2026-12-12T01:54:24Z)
- Complete: P2 (2026-12-12T01:54:24Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-12T01:54:24Z` |
| End | `2026-12-12T01:59:20Z` |
| Wall clock | `4` |
| Wall clock (s) | `296` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Docs edit pass: subagent, 1 cycle, 5 edits, prose-check exit 0 (2026-12-12T01:59:05Z)
- Complete: P3 (2026-12-12T01:59:20Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-12T01:59:20Z` |
| End | `2026-12-12T02:04:50Z` |
| Wall clock | `5` |
| Wall clock (s) | `330` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 0 (2026-12-12T01:59:29Z)
- Complete: P4 (2026-12-12T01:59:29Z)

- P4 closed: 2026-12-12T02:04:50Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `27` |
| Total wall clock (s) | `1654` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `0` |
| Phases skipped | `none` |
- CI duration: 21s (run 48916404774, 2026-12-12T02:04:58Z)
- Merged: PR #33 (2026-12-12T02:04:50Z)

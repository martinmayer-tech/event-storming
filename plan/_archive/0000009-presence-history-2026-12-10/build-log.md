---
title: "Build Log - 0000009-presence-history"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000009-presence-history

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000009-presence-history` |
| Pipeline start | `2026-12-10T05:23:24Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-10T05:23:24Z` |
| End | `2026-12-10T05:27:18Z` |
| Wall clock | `3` |
| Wall clock (s) | `234` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: clean-clone run started, output at /tmp/claude-0/s/254905690561/scratchpad/baseline-0009.log (2026-12-10T05:23:32Z)
- Backlog: left 0000015 open, because it serves the CI gate and not presence or history (2026-12-10T05:24:11Z)
- P0 exchange (presence source): Q: where does presence come from? / A: a server registry of Yjs links, event streams, and REST calls within 60 s. [source: agent] (2026-12-10T05:26:18Z)
- P0 exchange (names): Q: how does the server name an actor? / A: preferred_username for a person and the token name for an agent, never client state. [source: agent] (2026-12-10T05:26:18Z)
- P0 exchange (history store): Q: where does history live? / A: a new canvas_history table in an additive migration 004, capped at 10,000 rows per canvas. [source: agent] (2026-12-10T05:26:18Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.9.0. New routes and a new table, and no API breaks. [source: p0-start-version-bump] (2026-12-10T05:26:18Z)
- Scope Lock (happy path): an agent adds a sticky, and the browser shows it in presence and history with an Agent badge. [source: agent] (2026-12-10T05:26:18Z)
- Scope Lock (first-run path): on a new canvas presence lists only the person, and history reads No changes yet. [source: agent] (2026-12-10T05:26:18Z)
- Scope Lock (error path): a request without a valid token gets 401, and a bad history cursor gets 400 invalid-query. [source: agent] (2026-12-10T05:26:18Z)
- Scope Lock (cross-session continuity): history survives a restart in PostgreSQL. Presence rebuilds from live links. [source: agent] (2026-12-10T05:26:18Z)
- Baseline: clean clone passed 638 and skipped 1, with no failed suite (2026-12-10T05:27:14Z)
- Complete: P0 (2026-12-10T05:27:18Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-10T05:27:18Z` |
| End | `2026-12-10T05:31:50Z` |
| Wall clock | `4` |
| Wall clock (s) | `272` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `3` |
| MCP calls | `0` |
| Parallel task batches | `1` |
| Notes | `none` |
- Dispatch: 3 P1 writers in one batch, for requirements, ADR and plan, and migration and OpenAPI (2026-12-10T05:27:48Z)
- Complete: P1 (2026-12-10T05:31:50Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-10T05:32:05Z` |
| End | `2026-12-10T05:57:51Z` |
| Wall clock | `25` |
| Wall clock (s) | `1546` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `7` |
| MCP calls | `0` |
| Parallel task batches | `3` |
| Notes | `none` |
- Dispatch: batch 1 runs U1 history store and U2 presence registry in parallel (2026-12-10T05:32:17Z)
- RED: U1 (2026-12-10T05:34:06Z)
- RED: U2 (2026-12-10T05:34:06Z)
- GREEN: U2 (2026-12-10T05:35:37Z)
- RED: U1 (2026-12-10T05:35:47Z)
- GREEN: U1 (2026-12-10T05:36:27Z)
- Done: U2 (code, primary, medium, 2026-12-10T05:37:28Z)
- Tests run: REQ-001: src/sync-server/test/presence.test.ts, src/sync-server/test/canvas-api.test.ts (2026-12-10T05:37:28Z)
- Done: U1 (code, primary, medium, 2026-12-10T05:39:18Z)
- Tests run: REQ-003: src/sync-server/test/history.test.ts, src/sync-server/test/history-store.test.ts, src/sync-server/test/storage.test.ts (2026-12-10T05:39:18Z)
- Deviation: U1 adds an agent name fallback, a history-push-failed log, and a re-append on a lost merge. ADR-0023 build notes record them (2026-12-10T05:39:18Z)
- Dispatch: batch 2 runs U3 routes, U4 browser panels, and U5 MCP tools in parallel (2026-12-10T05:39:46Z)
- RED: U5 (2026-12-10T05:40:59Z)
- GREEN: U5 (2026-12-10T05:41:13Z)
- RED: U4 (2026-12-10T05:41:27Z)
- RED: U3 (2026-12-10T05:41:57Z)
- Done: U5 (code, primary, medium, 2026-12-10T05:42:17Z)
- Tests run: REQ-005: src/agent-mcp/test/activity-tools.test.ts, bin.test.ts, docs.test.ts, sticky-tools.test.ts (2026-12-10T05:42:17Z)
- Deviation: the agent updated the tool count in sticky-tools.test.ts, a file outside the U5 Writes list (2026-12-10T05:42:17Z)
- GREEN: U3 (2026-12-10T05:42:43Z)
- GREEN: U4 (2026-12-10T05:43:31Z)
- Done: U4 (code, primary, medium, 2026-12-10T05:44:25Z)
- Tests run: REQ-001, REQ-002: src/canvas-web/test/presence-list.test.tsx, src/canvas-web/test/history-panel.test.tsx (2026-12-10T05:44:26Z)
- Deviation: the agent wired the history API in main.tsx, a file outside the U4 Writes list (2026-12-10T05:44:30Z)
- Deviation: the presence list takes the REQ-001 name People on this canvas, and the plan now matches (2026-12-10T05:44:30Z)
- Done: U3 (code, primary, medium, 2026-12-10T05:45:15Z)
- Tests run: REQ-004, REQ-003: src/sync-server/test/presence-history-api.test.ts, src/sync-server/test/history-wiring.test.ts (2026-12-10T05:45:15Z)
- Deviation: REQ-004 now names the 403 code forbidden, as openapi.yaml and GET /stickies do (2026-12-10T05:45:15Z)
- Dispatch: batch 3 runs U6 browser test and U7 living docs in parallel (2026-12-10T05:45:42Z)
- RED: U6 (2026-12-10T05:46:42Z)
- GREEN: U6 (2026-12-10T05:46:57Z)
- Done: U6 (code, primary, medium, 2026-12-10T05:48:15Z)
- Tests run: REQ-002: src/e2e/tests/presence-history.spec.ts, 5 of 5 repeat runs passed (2026-12-10T05:48:15Z)
- RED: U7 (2026-12-10T05:53:28Z)
- GREEN: U7 (2026-12-10T05:53:35Z)
- Done: U7 (content, primary, medium, 2026-12-10T05:53:35Z)
- Deviation: U7 also updated decisions-index.md and dependency-graph.md, which the ship check required (2026-12-10T05:53:35Z)
- Deviation: the agent fixed stale table lists in sync-server purpose.md and dependencies.md (2026-12-10T05:53:35Z)
- Tests run: full suite: 705 passed, 0 failed, 1 skipped in a clean clone (2026-12-10T05:57:51Z)
- Complete: P2 (2026-12-10T05:57:51Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-10T05:57:54Z` |
| End | `2026-12-10T13:00:47Z` |
| Wall clock | `422` |
| Wall clock (s) | `25373` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `3` |
| MCP calls | `0` |
| Parallel task batches | `1` |
| Notes | `none` |
- Checks: no new library, lint clean, typecheck clean in 5 packages, archetype gates none installed (2026-12-10T05:58:43Z)
- Baseline check: no new failing suite against the P2 full run (2026-12-10T05:58:44Z)
- Dispatch: verification, security review, and docs edit pass run in parallel (2026-12-10T05:58:44Z)
- Docs edit pass: 13 fixes in 9 docs over 1 cycle, and prose-check exits 0 (2026-12-10T12:46:07Z)
- RED: P3-security (2026-12-10T12:47:24Z)
- GREEN: P3-security (2026-12-10T12:47:49Z)
- Done: P3-security (code, inline, none, 2026-12-10T12:47:49Z)
- Rework: REQ-002 (P3-security): the browser counted UTF-16 units, so emoji names and excerpts failed the page (S-001) (2026-12-10T12:48:03Z)
- Rework: REQ-001 (P3-security): an email-shaped preferred_username reached every member (S-002) (2026-12-10T12:48:03Z)
- Rework: REQ-004 (P3-security): a before value over the bigint maximum gave 500, not 400 (S-004) (2026-12-10T12:48:04Z)
- Tests run: full suite: 707 passed, 0 failed, 1 skipped in a clean clone after the P3 fix (2026-12-10T13:00:47Z)
- Accepted: 15 criteria verified, 1 clause not-verifiable, and no critical or high finding (2026-12-10T13:00:47Z)
- Complete: P3 (2026-12-10T13:00:47Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-10T13:00:53Z` |
| End | `2026-12-10T18:01:05Z` |
| Wall clock | `300` |
| Wall clock (s) | `18012` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 3, the P3 security rework, two manifest fixes, and one P0 close line (2026-12-10T13:01:38Z)
- Complete: P4 (2026-12-10T13:01:38Z)
- Version: 0.9.0 in product.yml, docs/about.md, and the agent-mcp package, manifest, and server version test (2026-12-10T13:02:10Z)

- P4 closed: 2026-12-10T18:01:05Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `757` |
| Total wall clock (s) | `45461` |
| Total agents spawned | `13` |
| Total MCP calls | `0` |
| Phases using parallelism | `3` |
| Primary tier agent calls | `13` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `3` |
| Phases skipped | `none` |
- Rework: REQ-002 (P4-ci): the Performance gate failed twice. A closed panel still parsed each history push, and a bulk import sent 2,000 (2026-12-10T17:49:59Z)
- Deviation: the agent wrote the P4 CI fix with Python after the archive, which passed the design guard. The human chose to keep it (2026-12-10T17:49:59Z)
- CI duration: 12s (run 48608948124, 2026-12-10T18:05:40Z)
- Merged: PR #11 (2026-12-10T18:01:05Z)

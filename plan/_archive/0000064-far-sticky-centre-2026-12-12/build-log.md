---
title: "Build Log - 0000064-far-sticky-centre"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000064-far-sticky-centre

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000064-far-sticky-centre` |
| Pipeline start | `2026-12-12T15:21:36Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-12T15:21:36Z` |
| End | `2026-12-12T15:23:24Z` |
| Wall clock | `1` |
| Wall clock (s) | `108` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: started in a clean clone with the test database, output in the scratchpad as 0000064/baseline.txt (2026-12-12T15:23:24Z)
- Track: light (one bound on each sticky input path) (2026-12-12T15:23:24Z)
- Backlog: empty, nothing to pull in (2026-12-12T15:23:24Z)
- Adoption mode: standard-iterative, signal plan/_archive/ holds 0000001 to 0000063 (2026-12-12T15:23:24Z)
- P0 exchange (expected behaviour): Q: what should hold? / A: every new or moved sticky stays within 1e8, which the view can centre at any scale. [source: agent, roadmap row 0000064] (2026-12-12T15:23:24Z)
- P0 exchange (acceptance check): Q: how does the run prove it? / A: model, route, tool, and page tests, then a REST call and a browser check. [source: agent] (2026-12-12T15:23:24Z)
- P0 exchange (version): Q: version bump? / A: patch on four components. The product follows to 0.24.19. [source: p0-start-version-bump] (2026-12-12T15:23:24Z)
- Skipped: Scope Lock self-check and Discovery Gate Checklist (light track) (2026-12-12T15:23:24Z)
- Design confirmed: agent (2026-12-12T15:23:24Z)
- Run speed: standard (2026-12-12T15:23:24Z)
- Complete: P0 (2026-12-12T15:23:24Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-12T15:23:24Z` |
| End | `2026-12-12T15:24:36Z` |
| Wall clock | `1` |
| Wall clock (s) | `72` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Consistency check: clean (2026-12-12T15:24:36Z)
- Complete: P1 (2026-12-12T15:24:36Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-12T15:24:36Z` |
| End | `2026-12-12T15:37:39Z` |
| Wall clock | `13` |
| Wall clock (s) | `783` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-12T15:24:58Z)
- GREEN: U1 (2026-12-12T15:26:14Z)
- Done: U1 (code, inline, none, 2026-12-12T15:26:14Z)
- Tests run: REQ-001: src/board-model/test/board-model.test.ts, schema.test.ts, canvas-json.test.ts (2026-12-12T15:26:14Z)
- RED: U2 (2026-12-12T15:26:36Z)
- GREEN: U2 (2026-12-12T15:27:00Z)
- Done: U2 (code, inline, none, 2026-12-12T15:27:00Z)
- Tests run: REQ-001: src/sync-server/test/canvas-api.test.ts (2026-12-12T15:27:00Z)
- RED: U3 (2026-12-12T15:27:09Z)
- GREEN: U3 (2026-12-12T15:27:33Z)
- Done: U3 (code, inline, none, 2026-12-12T15:27:33Z)
- Tests run: REQ-003: src/agent-mcp/test/sticky-tools.test.ts (2026-12-12T15:27:33Z)
- RED: U4 (2026-12-12T15:27:41Z)
- GREEN: U4 (2026-12-12T15:28:02Z)
- Done: U4 (code, inline, none, 2026-12-12T15:28:02Z)
- Tests run: REQ-002: src/canvas-web/test/keyboard-move.test.tsx (2026-12-12T15:28:02Z)
- RED: U5 (2026-12-12T15:28:16Z)
- GREEN: U5 (2026-12-12T15:29:13Z)
- Done: U5 (content, inline, none, 2026-12-12T15:29:13Z)
- Docs check: ship ok after the overview, registry, and graph gained ADR-0080 (2026-12-12T15:29:13Z)
- Deviation: the P3 probe draft showed the edit form X and Y fields as a fifth write path. REQ-002 and the plan gained U6. (2026-12-12T15:33:12Z)
- RED: U6 (2026-12-12T15:33:12Z)
- GREEN: U6 (2026-12-12T15:33:50Z)
- Done: U6 (code, inline, none, 2026-12-12T15:33:50Z)
- Rework: REQ-002 (U6): the native max on X blocked Save for an older far sticky, so the bounds now include the opened value (2026-12-12T15:33:50Z)
- Tests run: REQ-002: src/canvas-web/test/edit-move-delete.test.tsx (2026-12-12T15:33:50Z)
- Tests run: full suite: 1123 passed, 0 failed, 1 skipped (2026-12-12T15:37:39Z)
- Complete: P2 (2026-12-12T15:37:39Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-12T15:37:39Z` |
| End | `2026-12-12T15:40:37Z` |
| Wall clock | `2` |
| Wall clock (s) | `178` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Docs edit pass: 1 subagent, 2 cycles, 5 edits, prose-check exit 0 (2026-12-12T15:40:37Z)
- Self-correction: the first probe runs at some distances printed nothing, because the drag skipped the scroll step. The probe gained it. (2026-12-12T15:40:37Z)
- Complete: P3 (2026-12-12T15:40:37Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-12T15:40:38Z` |
| End | `2026-12-12T15:47:55Z` |
| Wall clock | `7` |
| Wall clock (s) | `437` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 3 (2026-12-12T15:40:48Z)
- Complete: P4 (2026-12-12T15:40:48Z)

- P4 closed: 2026-12-12T15:47:55Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `26` |
| Total wall clock (s) | `1579` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `3` |
| Phases skipped | `none` |
- CI duration: 24s (run 48992999677, 2026-12-12T15:48:04Z)
- Merged: PR #66 (2026-12-12T15:47:55Z)

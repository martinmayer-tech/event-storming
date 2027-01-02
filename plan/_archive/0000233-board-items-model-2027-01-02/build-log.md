---
title: "Build Log - 0000233-board-items-model"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000233-board-items-model

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000233-board-items-model` |
| Pipeline start | `2027-01-02T06:57:33Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `fast` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2027-01-02T06:57:33Z` |
| End | `2027-01-02T07:02:28Z` |
| Wall clock | `4` |
| Wall clock (s) | `295` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: not run locally. The human asked for targeted local specs only (batch before CI). Main CI run 53262905047 on 2762735e sets the baseline. (2027-01-02T07:02:18Z)
- Track: full. The bundle adds the items Yjs root, a schema change. (2027-01-02T07:02:18Z)
- Backlog pickup: none open. (2027-01-02T07:02:18Z)
- Self-check, behaviour: people and agents add shapes, strokes, free text, and plain stickies that sync live, undo, lock, export, and pass the server check. (2027-01-02T07:02:18Z)
- Self-check, acceptance: unit tests for the item rules, parsers, hit test, and simplification. REST, MCP, and scene tests. A Playwright spec per tool on Chromium, Firefox, and WebKit, with a phone viewport. (2027-01-02T07:02:18Z)
- Version: 0.66.0, a minor bump from 0.65.0. (2027-01-02T07:02:18Z)
- Scope Lock (happy path): a person adds a shape, types text into it, and a second page shows it at once [source: agent] (2027-01-02T07:02:23Z)
- Scope Lock (first-run path): a board with no items opens as before, and the first item creates the items root [source: agent] (2027-01-02T07:02:23Z)
- Scope Lock (error path): the sync server refuses an item that breaks a rule, and the board stays as it was [source: agent] (2027-01-02T07:02:23Z)
- Scope Lock (cross-session continuity): a stroke in progress stays on the page until the pointer lifts [source: agent] (2027-01-02T07:02:23Z)
- Scope Lock complete. All four scenario paths captured. (2027-01-02T07:02:23Z)
- Design confirmed: agent (2027-01-02T07:02:23Z)
- Run speed: fast (2027-01-02T07:02:23Z)
- Complete: P0 (2027-01-02T07:02:28Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2027-01-02T07:02:28Z` |
| End | `2027-01-02T07:06:06Z` |
| Wall clock | `3` |
| Wall clock (s) | `218` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P1 (2027-01-02T07:06:06Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2027-01-02T07:06:06Z` |
| End | `2027-01-02T07:48:44Z` |
| Wall clock | `42` |
| Wall clock (s) | `2558` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `2` |
| MCP calls | `0` |
| Parallel task batches | `1` |
| Notes | `none` |
- RED: U1 (2027-01-02T07:07:09Z)
- GREEN: U1 (2027-01-02T07:09:58Z)
- Tests run: REQ-001: board-model items.test.ts and the board-model suite, 594 passed (2027-01-02T07:09:58Z)
- Done: U1 (code, inline, none, 2027-01-02T07:09:58Z)
- RED: U2 (2027-01-02T07:12:37Z)
- GREEN: U2 (2027-01-02T07:14:27Z)
- Done: U2 (code, sonnet, none, 2027-01-02T07:14:28Z)
- RED: U3 (2027-01-02T07:16:14Z)
- RED: U5 (2027-01-02T07:16:35Z)
- RED: U4 (2027-01-02T07:19:15Z)
- GREEN: U3 (2027-01-02T07:20:09Z)
- Done: U3 (code, sonnet, none, 2027-01-02T07:20:10Z)
- GREEN: U4 (2027-01-02T07:23:27Z)
- Done: U4 (code, sonnet, none, 2027-01-02T07:23:34Z)
- Tests run: REQ-006: board-model test/items-export.test.ts and the full board-model suite, 34 files, 602 tests (2027-01-02T07:23:34Z)
- Tests run: REQ-001: sync-server test/items-api.test.ts and the full sync-server suite, 68 files, 709 passed, 138 skipped (2027-01-02T07:23:34Z)
- Tests run: REQ-002: sync-server test/items-api.test.ts, agent-mcp test/item-tools.test.ts and the full agent-mcp suite, 38 files, 328 tests (2027-01-02T07:23:34Z)
- GREEN: U5 (2027-01-02T07:26:16Z)
- Done: U5 (code, sonnet, none, 2027-01-02T07:26:16Z)
- Tests run: REQ-001, REQ-003 to REQ-005: src/canvas-web/test/items.test.tsx 27 passed, canvas-web suite 108 files and 1128 tests passed (2027-01-02T07:26:20Z)
- Deviation: the highlighter draws in z order like every item, not under the pen strokes. ADR-0242 now says so. (2027-01-02T07:31:48Z)
- Rework: REQ-004 (U5): in Chromium a second finger could still draw, since the item listener may register before the touch listener. It now counts touch pointers itself. (2027-01-02T07:43:32Z)
- Rework: REQ-003 (U5): the item toolbar sat under the board header on a phone. It now sits below the header. (2027-01-02T07:43:32Z)
- RED: U6 (2027-01-02T07:43:33Z)
- GREEN: U6 (2027-01-02T07:43:34Z)
- Tests run: REQ-003 to REQ-005: src/e2e/tests/items.spec.ts, 5 passed in Chromium on a throwaway stack (Keycloak 18080, sync server 1240, preview 5180). This Mac lacks Firefox and WebKit builds, so CI runs them. (2027-01-02T07:43:41Z)
- Done: U6 (code, inline, none, 2027-01-02T07:43:41Z)
- RED: U7 (2027-01-02T07:43:41Z)
- GREEN: U7 (2027-01-02T07:43:42Z)
- Done: U7 (content, inline, none, 2027-01-02T07:43:42Z)
- Tests run: full suite: 3070 passed, 0 failed. Lint and types pass. (2027-01-02T07:48:44Z)
- Full suite parts: board-model 602, sync-server 709 with 138 skipped, agent-mcp 328, canvas-web 1129, e2e units 309. (2027-01-02T07:48:44Z)
- Departure: U2 to U5 ran as two subagents, each with its own test-first loop. The pack asks for test-writer, implementer, and refactor tracks with the improvement loop. U1, U6, and U7 ran inline. (2027-01-02T07:48:44Z)
- Complete: P2 (2027-01-02T07:48:44Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2027-01-02T07:48:44Z` |
| End | `2027-01-02T07:53:00Z` |
| Wall clock | `4` |
| Wall clock (s) | `256` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Docs edit pass: 10 changed docs, 1 cycle, prose-check exit 0. (2027-01-02T07:53:00Z)
- Accepted: every criterion verified, one not-verifiable, one unverified with a unit test. No critical or high finding. (2027-01-02T07:53:00Z)
- Complete: P3 (2027-01-02T07:53:00Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2027-01-02T07:53:00Z` |
| End | `2027-01-02T08:18:58Z` |
| Wall clock | `25` |
| Wall clock (s) | `1558` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 2, both in P2 Rework lines. (2027-01-02T07:53:51Z)
- Complete: P4 (2027-01-02T07:53:51Z)

- P4 closed: 2027-01-02T08:18:58Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `81` |
| Total wall clock (s) | `4885` |
| Total agents spawned | `3` |
| Total MCP calls | `0` |
| Phases using parallelism | `1` |
| Primary tier agent calls | `3` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `2` |
| Phases skipped | `none` |
- CI duration: 49s (run 53270424701, 2027-01-02T08:19:32Z)
- Merged: PR #288 (2027-01-02T08:18:58Z)

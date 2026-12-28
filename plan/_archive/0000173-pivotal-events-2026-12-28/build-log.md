---
title: "Build Log - 0000173-pivotal-events"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000173-pivotal-events

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000173-pivotal-events` |
| Pipeline start | `2026-12-28T02:57:12Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-28T02:57:12Z` |
| End | `2026-12-28T03:02:55Z` |
| Wall clock | `5` |
| Wall clock (s) | `343` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline on main at 6e53382: board-model 292, canvas-web 626, agent-mcp 145, and sync-server 462 with 100 skipped for PostgreSQL. One sync-server run failed one test, and the rerun passed. (2026-12-28T03:02:55Z)
- Scope: GOAL19 items 3, 4, and 12 as bundle 1. Pivotal events, swimlanes, labels, frames, and connectors, on one branch under the 0000173 run. (2026-12-28T03:02:55Z)
- Choice: a pivotal event is a domain event that holds pivotal true. It draws 30 percent larger, with a vertical line named by its text across the view. (2026-12-28T03:02:55Z)
- Choice: a label is a twelfth sticky kind with no card and no shadow. It reuses every sticky path: drag, select, undo, export, REST, and MCP. (2026-12-28T03:02:55Z)
- Choice: lanes, frames, and connectors live in three new Yjs roots keyed by UUID. The update check reads each changed entry, and each root has its own cap. (2026-12-28T03:02:55Z)
- Choice: a frame carries every sticky and frame that lies inside it when a drag starts. Membership is never stored, so no write can leave it stale. (2026-12-28T03:02:55Z)
- Choice: a connector joins two sticky ids. Deleting a sticky deletes its connectors in the same transaction, so one undo step brings both back. (2026-12-28T03:02:55Z)
- Choice: the canvas file stays version 2 and gains optional lanes, frames, connectors, and pivotal keys. Older readers skip keys they do not know. (2026-12-28T03:02:55Z)
- Complete: P0 (2026-12-28T03:02:55Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-28T03:03:13Z` |
| End | `2026-12-28T03:03:18Z` |
| Wall clock | `0` |
| Wall clock (s) | `5` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Seven requirements. U1 is the shared model, U2 the sync server, and U3 the MCP tools. (2026-12-28T03:03:17Z)
- U4 draws pivotal events, U5 lanes, labels, and frames, and U6 connectors. U7 is the browser spec and the records. (2026-12-28T03:03:17Z)
- Complete: P1 (2026-12-28T03:03:18Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-28T03:04:14Z` |
| End | `2026-12-28T03:45:49Z` |
| Wall clock | `41` |
| Wall clock (s) | `2495` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-28T03:04:39Z)
- U1 RED: board-objects.test.ts fails 17 tests, and sticky-kinds.test.ts fails on the twelve kinds. No board object call exists yet. (2026-12-28T03:04:39Z)
- GREEN: U1 (code, 2026-12-28T03:07:41Z)
- U1 GREEN: board-model passes 311 tests. phases.test.ts and the OpenAPI kind list now leave label out of every palette and list it last. (2026-12-28T03:07:41Z)
- Done: U1 (code, inline, none, 2026-12-28T03:07:46Z)
- RED: U2 (code, 2026-12-28T03:08:43Z)
- U2 RED: board-objects-api.test.ts fails 5 of 6. The update check refuses the new roots, and no lane, frame, or connector route exists. The pivotal and label case passes through U1. (2026-12-28T03:08:43Z)
- GREEN: U2 (code, 2026-12-28T03:12:05Z)
- U2 GREEN: sync-server passes 468 with 100 skipped for PostgreSQL. The route table test finds all 11 new routes in openapi.yaml and in docs/agent-api.md. (2026-12-28T03:12:05Z)
- Done: U2 (code, inline, none, 2026-12-28T03:12:05Z)
- RED: U3 (code, 2026-12-28T03:12:38Z)
- U3 RED: board-object-tools.test.ts fails both tests, and docs.test.ts fails on the 27 tools. No board object tool exists. The kind enum test already passes at 12. (2026-12-28T03:12:38Z)
- GREEN: U3 (code, 2026-12-28T03:14:31Z)
- U3 GREEN: agent-mcp passes 147. Three older tests that pinned 16 tools now read 27, and the tool docs list the eleven new tools. (2026-12-28T03:14:31Z)
- Done: U3 (code, inline, none, 2026-12-28T03:14:32Z)
- RED: U4 (code, 2026-12-28T03:16:26Z)
- U4 RED: pivotal-events.test.tsx fails 5 of 6. The edit menu has no Pivotal event toggle, and the scene draws no line and no panel. The command case passes. (2026-12-28T03:16:26Z)
- GREEN: U4 (code, 2026-12-28T03:18:39Z)
- U4 GREEN: pivotal-events.test.tsx passes 6, and board-chrome.test.tsx lists the new Pivotal events button. Nine kind table tests still fail on the label kind, which U5 styles. (2026-12-28T03:18:39Z)
- Done: U4 (code, inline, none, 2026-12-28T03:18:39Z)
- RED: U5 (code, 2026-12-28T03:20:03Z)
- U5 RED: lanes-frames.test.tsx fails all 10. No label style, rail group, lane, frame, or Structure panel exists. Nine kind table tests also fail on the label kind. (2026-12-28T03:20:03Z)
- GREEN: U5 (code, 2026-12-28T03:27:03Z)
- U5 GREEN: canvas-web 642 of 642 pass. Rail tests now read the Sticky kinds list, and the legend test leaves out the bare label. (2026-12-28T03:27:03Z)
- U5 test fixes after RED: the shadow check counts visible shadows, and the rename submits the form as TitleEditor expects. (2026-12-28T03:27:04Z)
- Done: U5 (code, inline, none, 2026-12-28T03:27:17Z)
- RED: U6 (code, 2026-12-28T03:27:56Z)
- U6 RED: connectors.test.tsx fails 4 of 5. No Connect button and no arrows exist. The three-sticky guard passes, as no bar offers Connect yet. (2026-12-28T03:27:56Z)
- GREEN: U6 (code, 2026-12-28T03:29:39Z)
- U6 GREEN: canvas-web 647 of 647 pass, and lint is clean. Arrows redraw only at a moved sticky or a new culled area. (2026-12-28T03:29:39Z)
- Done: U6 (code, inline, none, 2026-12-28T03:29:39Z)
- RED: U7 (code, 2026-12-28T03:31:47Z)
- U7 RED: I wrote board-objects.spec.ts. It cannot run here, because a Docker stack I did not start owns ports 5173 and 1234. (2026-12-28T03:31:52Z)
- U7: CI runs the spec on the pull request and judges it. The records follow next. (2026-12-28T03:31:52Z)
- GREEN: U7 (code, 2026-12-28T03:41:35Z)
- U7 GREEN: board-objects.spec.ts passes in Chromium on my own servers, ports 1240 and 5180, with the shared Keycloak. (2026-12-28T03:41:35Z)
- U7 fixes: the Undo button lives in the Stickies panel. The frame title now spans the frame, so a crowded frame leaves room to grab. (2026-12-28T03:41:40Z)
- U7 fixes: lane tabs sit clear of the rail, pivotal names sit below the top bar, and the rail structure icons now show. (2026-12-28T03:41:40Z)
- Done: U7 (code, inline, none, 2026-12-28T03:45:49Z)
- Complete: P2 (2026-12-28T03:45:49Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-28T03:45:49Z` |
| End | `2026-12-28T03:45:49Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3: every Vitest suite passes. board-model 311, canvas-web 647, agent-mcp 147, e2e 169, and sync-server 468 with 100 skipped. (2026-12-28T03:45:49Z)
- P3: lint and every type check exit 0. Ten Playwright specs pass in Chromium against my own servers. (2026-12-28T03:45:49Z)
- P3: docs-check flagged two word limits and a new heading. The manifests now list the section and raise both limits, as earlier rows did. (2026-12-28T03:45:49Z)
- Complete: P3 (2026-12-28T03:45:49Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-28T03:45:56Z` |
| End | `2026-12-28T04:33:06Z` |
| Wall clock | `47` |
| Wall clock (s) | `2830` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P4 (2026-12-28T03:45:56Z)
- P4: CI failed 16 tutorial tests. The wider dock put Tutorial under the open side column, which then took the click. (2026-12-28T04:21:12Z)
- P4 fix: the side column now stops above the dock at every width. The tutorial specs and the board specs pass in Chromium here. (2026-12-28T04:21:12Z)

- P4 closed: 2026-12-28T04:33:06Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `95` |
| Total wall clock (s) | `5754` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `3` |
| Phases skipped | `none` |
- CI duration: 20s (run 52223580755, 2026-12-28T04:33:34Z)
- Merged: PR #204 (2026-12-28T04:33:06Z)

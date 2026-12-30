---
title: "Build Log - 0000202-pivotal-event-columns"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000202-pivotal-event-columns

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000202-pivotal-event-columns` |
| Pipeline start | `2026-12-30T03:35:50Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-30T03:35:50Z` |
| End | `2026-12-30T03:36:07Z` |
| Wall clock | `0` |
| Wall clock (s) | `17` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: on the live board, an add_stickies hotspot linked to a pivotal event landed one column right of it, at x 4703 against 4492. Row 0000202 fixes it. (2026-12-30T03:36:06Z)
- Root cause: ADR-0200 sends a pivotal event's stickies below into a clear column after it, in both layoutBatch and planArrangement. Stickies above stay in its column. (2026-12-30T03:36:06Z)
- Choice: a pivotal event's stickies below stack in its own column, as a normal event's do. The column is as wide as its widest sticky plus the gap. (2026-12-30T03:36:07Z)
- Choice: the dashed line passes behind the pivotal event's own stickies, as it already sits under every sticky (ADR-0199). (2026-12-30T03:36:07Z)
- Choice: eventLinkHolds and the tidy's nearest event drop the pivotal reach, so a pivotal event's column is its own width like any event. (2026-12-30T03:36:07Z)
- Choice: ADR-0204 supersedes the clear column of ADR-0200 and the pivotal reach of ADR-0202. Their other parts stand. (2026-12-30T03:36:07Z)
- Baseline: the clean clone test needs pnpm on PATH, which this machine lacks. The run uses each package's own suite instead. (2026-12-30T03:36:07Z)
- Complete: P0 (2026-12-30T03:36:07Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-30T03:36:07Z` |
| End | `2026-12-30T03:36:28Z` |
| Wall clock | `0` |
| Wall clock (s) | `21` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Four requirements live in plan/current/requirements. The lead builds every unit inline, test first, with no helper. (2026-12-30T03:36:23Z)
- U1 is the batch column, and U2 the tidy column. U3 is the event link rule, and U4 the docs, the tool text, the ADR, and the records. (2026-12-30T03:36:28Z)
- Complete: P1 (2026-12-30T03:36:28Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-30T03:36:28Z` |
| End | `2026-12-30T03:48:28Z` |
| Wall clock | `12` |
| Wall clock (s) | `720` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-30T03:37:45Z)
- RED: U2 (code, 2026-12-30T03:37:45Z)
- RED: U3 (code, 2026-12-30T03:37:45Z)
- U1 to U3 RED: pivotal-columns.test.ts fails 8 of 11, and the summary case fails 1. A batch puts the hotspot 201 pixels right of its pivotal event, and Tidy up 224. (2026-12-30T03:37:45Z)
- GREEN: U1 (code, 2026-12-30T03:41:35Z)
- GREEN: U2 (code, 2026-12-30T03:41:35Z)
- GREEN: U3 (code, 2026-12-30T03:41:35Z)
- U1 to U3 GREEN: board-model 478 of 478 and agent-mcp 299 of 299 pass. Four older tests now assert the pivotal event's own column. (2026-12-30T03:41:35Z)
- Done: U1 (code, inline, none, 2026-12-30T03:48:21Z)
- Done: U2 (code, inline, none, 2026-12-30T03:48:21Z)
- Done: U3 (code, inline, none, 2026-12-30T03:48:21Z)
- RED: U4 (docs, 2026-12-30T03:48:21Z)
- U4 GREEN: ADR-0204, the tool text, the MCP and API pages, the contracts, the coverage pages, and the component versions match the change. (2026-12-30T03:48:21Z)
- P2 used no helper. eslint passes, and tsc passes in five packages. (2026-12-30T03:48:21Z)
- GREEN: U4 (docs, 2026-12-30T03:48:28Z)
- Done: U4 (docs, inline, none, 2026-12-30T03:48:28Z)
- Complete: P2 (2026-12-30T03:48:28Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-30T03:48:28Z` |
| End | `2026-12-30T03:49:12Z` |
| Wall clock | `0` |
| Wall clock (s) | `44` |
| Model tier | primary |
| Skills loaded | ravintio-validate |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 478, agent-mcp 299, canvas-web 874, e2e vitest 173, sync-server 588 with 115 skipped. eslint and tsc pass. (2026-12-30T03:49:12Z)
- Self-correction: board-tools.test.ts passed by seeded chance with the old clear column assertion. It now expects the sticky in the pivotal event's column. (2026-12-30T03:49:12Z)
- Self-correction: product.yml stays 0.50.0. The product version follows the highest component version, and a bump to 0.51.0 failed product-version.test.ts. (2026-12-30T03:49:12Z)
- P3 accepted: docs-check and prose-check pass. The live case test lines the hotspot up with its pivotal event after a batch and a tidy. (2026-12-30T03:49:12Z)
- Complete: P3 (2026-12-30T03:49:12Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-30T03:49:12Z` |
| End | `2026-12-30T04:22:07Z` |
| Wall clock | `32` |
| Wall clock (s) | `1975` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P4 stall: the webkit 1/2 job sat on a slow apt mirror for 21 minutes. A cancel and a rerun of that job passed, and every other check passed first time. (2026-12-30T04:22:32Z)
- Complete: P4 (2026-12-30T04:22:32Z)
- Note: one test run showed the U1, U2, and U3 results at once, so their RED and GREEN markers share a second. (2026-12-30T04:22:55Z)

- P4 closed: 2026-12-30T04:22:07Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `46` |
| Total wall clock (s) | `2777` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `2` |
| Phases skipped | `none` |
- Human waiver: Batched markers, 2026-12-30, one test run showed the U1, U2, and U3 RED results and one their GREEN results, under the human's standing waiver of 2026-12-27
- CI duration: 26s (run 52674078742, 2026-12-30T04:29:08Z)
- Merged: PR #232 (2026-12-30T04:22:07Z)

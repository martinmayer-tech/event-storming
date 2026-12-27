---
title: "Build Log - 0000170-smooth-board"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000170-smooth-board

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000170-smooth-board` |
| Pipeline start | `2026-12-27T16:55:49Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-27T16:55:49Z` |
| End | `2026-12-27T16:56:09Z` |
| Wall clock | `0` |
| Wall clock (s) | `20` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: canvas-web 587 tests pass on main at 2a55c9a. The addChildAt guard from ADR-0184 sits in syncScene, so audit finding 1 has landed. (2026-12-27T16:56:09Z)
- The perf scenario signed in with the Stickies panel open, so every phase drew 2,000 list rows. The panel now stays shut until its own phase. (2026-12-27T16:56:09Z)
- Before on main, paired on this machine: input latency p95 49.2 ms, blocking time 27 ms, and panel open 116 ms. (2026-12-27T16:56:09Z)
- Complete: P0 (2026-12-27T16:56:09Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-27T16:56:09Z` |
| End | `2026-12-27T16:56:09Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Four requirements. U1 extends the perf gate. U2 patches the sticky list by id and renders rows and the zoom readout alone. U3 makes the scene draw only what shows. U4 adds the Delete key, the reveal pan, the route split, the spec, and the records. (2026-12-27T16:56:09Z)
- Complete: P1 (2026-12-27T16:56:09Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-27T16:56:09Z` |
| End | `2026-12-27T17:06:53Z` |
| Wall clock | `10` |
| Wall clock (s) | `644` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-27T16:56:09Z)
- RED: U2 (code, 2026-12-27T16:56:09Z)
- RED: U3 (code, 2026-12-27T16:56:09Z)
- RED: U4 (code, 2026-12-27T16:56:09Z)
- GREEN: U1 (code, 2026-12-27T17:06:52Z)
- Done: U1 (code, inline, none, 2026-12-27T17:06:52Z)
- GREEN: U2 (code, 2026-12-27T17:06:52Z)
- Done: U2 (code, inline, none, 2026-12-27T17:06:52Z)
- GREEN: U3 (code, 2026-12-27T17:06:52Z)
- Done: U3 (code, inline, none, 2026-12-27T17:06:52Z)
- Self-correction: the first paired run had the Stickies panel open in every phase, as signIn opens it. The scenario now signs in with the panel shut and opens it in its own phase. (2026-12-27T17:06:52Z)
- Self-correction: the memoised rows made the panel open 20% slower, 115 to 138 ms. Rows out of view now skip layout and paint, and the open fell to 57 ms. (2026-12-27T17:06:52Z)
- GREEN: U4 (code, 2026-12-27T17:06:52Z)
- Done: U4 (code, inline, none, 2026-12-27T17:06:53Z)
- The flaky access spec waited a minute on a toggle that a refusal removed. openStickiesIfOffered now gives up after 5 seconds. (2026-12-27T17:06:53Z)
- Complete: P2 (2026-12-27T17:06:53Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-27T17:06:53Z` |
| End | `2026-12-27T17:08:41Z` |
| Wall clock | `1` |
| Wall clock (s) | `108` |
| Model tier | primary |
| Skills loaded | ravintio-verify |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- canvas-web 599 passed, e2e vitest 169, board-model 288, and sync-server 462 with 100 skipped for PostgreSQL. Lint and types exit 0. (2026-12-27T17:06:53Z)
- Paired perf on this machine: frame time fell to 0.476 of main, and input latency from 49.7 to 26.9 ms. (2026-12-27T17:07:02Z)
- Blocking time fell from 30 to 0 ms, and the panel open from 122.4 to 57.0 ms. (2026-12-27T17:07:02Z)
- smooth-board.spec.ts and five related spec files passed in Chromium on the agent's own servers. The macOS select case of keyboard.spec.ts failed, as it does on main here. (2026-12-27T17:07:02Z)
- Complete: P3 (2026-12-27T17:08:41Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-27T17:08:41Z` |
| End | `2026-12-27T17:32:45Z` |
| Wall clock | `24` |
| Wall clock (s) | `1444` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P4 (2026-12-27T17:08:41Z)

- Note: the four RED markers were logged together at 16:56:09Z after the work, so build-log-check reports batched markers. The human chose to archive as is on 2026-12-27.
- P4 closed: 2026-12-27T17:32:45Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `36` |
| Total wall clock (s) | `2216` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `2` |
| Phases skipped | `none` |
- CI duration: 556s (run 52143481959, 2026-12-27T17:33:53Z)
- Merged: PR #198 (2026-12-27T17:32:45Z)
- Human waiver: Batched markers, 2026-12-27, the human approved this waiver in chat on 2026-12-27

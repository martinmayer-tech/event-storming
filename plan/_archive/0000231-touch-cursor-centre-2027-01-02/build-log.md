---
title: "Build Log - 0000231-touch-cursor-centre"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000231-touch-cursor-centre

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000231-touch-cursor-centre` |
| Pipeline start | `2027-01-02T06:19:53Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `fast` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2027-01-02T06:19:53Z` |
| End | `2027-01-02T06:23:57Z` |
| Wall clock | `4` |
| Wall clock (s) | `244` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: not run locally. The human asked for targeted local specs only (batch before CI). Main CI run 53157990947 on b83b1d9f passed every job, so the baseline is None. (2027-01-02T06:23:24Z)
- Track: light. The bundle changes pointer handling and a name field across three components, with no new component, schema, or access rule. (2027-01-02T06:23:24Z)
- Backlog pickup: 0000231 and 0000232 pulled in, one per row of bundle 1. (2027-01-02T06:23:24Z)
- Design confirmed: agent (2027-01-02T06:23:56Z)
- Self-check, behaviour: a touch-only device shares its view centre as the cursor, and touches never move it. The voice icon shows the username, and the avatar tooltip adds the full name. (2027-01-02T06:23:56Z)
- Self-check, acceptance: unit tests for the centre maths, the pointer filter, the icon label, and the full name. A Chromium touch spec checks the centre cursor on a phone viewport. (2027-01-02T06:23:57Z)
- Version: 0.65.0, a minor bump from 0.64.0. (2027-01-02T06:23:57Z)
- Complete: P0 (2027-01-02T06:23:57Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2027-01-02T06:23:57Z` |
| End | `2027-01-02T06:25:51Z` |
| Wall clock | `1` |
| Wall clock (s) | `114` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator (light run) |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P1 (2027-01-02T06:25:51Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2027-01-02T06:25:51Z` |
| End | `2027-01-02T06:41:02Z` |
| Wall clock | `15` |
| Wall clock (s) | `911` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator (light run) |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2027-01-02T06:26:19Z)
- RED: U2 (2027-01-02T06:29:20Z)
- RED: U3 (2027-01-02T06:29:20Z)
- GREEN: U1 (2027-01-02T06:40:34Z)
- Done: U1 (content, inline, none, 2027-01-02T06:40:34Z)
- GREEN: U2 (2027-01-02T06:40:34Z)
- Done: U2 (content, inline, none, 2027-01-02T06:40:34Z)
- GREEN: U3 (2027-01-02T06:40:34Z)
- Done: U3 (content, inline, none, 2027-01-02T06:40:34Z)
- RED: U4 (2027-01-02T06:40:34Z)
- GREEN: U4 (2027-01-02T06:40:35Z)
- Done: U4 (content, inline, none, 2027-01-02T06:40:35Z)
- Tests run: REQ-001 and REQ-002: touch-cursor.test.ts, 10 passed. touch-cursor.spec.ts in Chromium, 1 passed, with live-cursors.spec.ts and touch-pan.spec.ts, 4 passed. (2027-01-02T06:40:35Z)
- Tests run: REQ-003 and REQ-004: voice-icons, voice-board, voice-session, and presence-list tests passed. sync-server voice-icons.test.ts, 4 passed. (2027-01-02T06:40:35Z)
- Browser specs ran on a throwaway stack: sync server 1240, vite preview 5180, and Keycloak 18080 from the realm file. The human's Keycloak refused the test team secret, so boards never connected there. (2027-01-02T06:40:55Z)
- Tests run: full suite: not run locally, as the human asked for targeted specs only. canvas-web 1101 and board-model 581 passed. 7 sync-server files with 62 tests passed. (2027-01-02T06:40:55Z)
- Complete: P2 (2027-01-02T06:41:02Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2027-01-02T06:41:02Z` |
| End | `2027-01-02T06:41:43Z` |
| Wall clock | `0` |
| Wall clock (s) | `41` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator (light run) |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Clean-clone suite: not run, as the human asked for targeted local specs only. CI runs the full suite on the PR, and P4 waits for it. (2027-01-02T06:41:43Z)
- Complete: P3 (2027-01-02T06:41:43Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2027-01-02T06:41:43Z` |
| End | `2027-01-02T06:54:56Z` |
| Wall clock | `13` |
| Wall clock (s) | `793` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator (light run) |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 9 (2027-01-02T06:42:14Z)
- Complete: P4 (2027-01-02T06:42:14Z)

- P4 closed: 2027-01-02T06:54:56Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `35` |
| Total wall clock (s) | `2103` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `9` |
| Phases skipped | `none` |
- CI duration: 580s (run 53261685912, 2027-01-02T06:55:17Z)
- Merged: PR #287 (2027-01-02T06:54:56Z)

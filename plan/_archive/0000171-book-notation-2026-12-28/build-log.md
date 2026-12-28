---
title: "Build Log - 0000171-book-notation"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000171-book-notation

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000171-book-notation` |
| Pipeline start | `2026-12-28T00:12:31Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-28T00:12:31Z` |
| End | `2026-12-28T00:14:11Z` |
| Wall clock | `1` |
| Wall clock (s) | `100` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline on main at 2ab7e82: board-model 288, canvas-web 599, and agent-mcp 145 pass. The design-tokens font test needed a fresh offline pnpm install first. (2026-12-28T00:14:10Z)
- Scope: GOAL19 item 1 plus two human asks on 2026-12-28. The Stickies kind picker shows icons, and each rail kind button explains its kind in a tooltip. (2026-12-28T00:14:11Z)
- Choice: value is two kinds, value created and value destroyed, so the sign shows in colour, shape, and name with no text parsing. (2026-12-28T00:14:11Z)
- Choice: the perf seed keeps the first eight kinds, so the paired perf numbers stay comparable with main. (2026-12-28T00:14:11Z)
- Complete: P0 (2026-12-28T00:14:11Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-28T00:14:11Z` |
| End | `2026-12-28T00:14:30Z` |
| Wall clock | `0` |
| Wall clock (s) | `19` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Five requirements. U1 adds the three kinds to the model. U2 draws the book notation and widens Pain points. U3 builds the kind picker. U4 adds the rail tooltips. U5 adds the spec and the records. (2026-12-28T00:14:30Z)
- Complete: P1 (2026-12-28T00:14:30Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-28T00:14:30Z` |
| End | `2026-12-28T00:34:04Z` |
| Wall clock | `19` |
| Wall clock (s) | `1174` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-28T00:15:50Z)
- GREEN: U1 (code, 2026-12-28T00:17:31Z)
- Done: U1 (code, inline, none, 2026-12-28T00:17:31Z)
- RED: U2 (code, 2026-12-28T00:18:45Z)
- GREEN: U2 (code, 2026-12-28T00:20:23Z)
- Done: U2 (code, inline, none, 2026-12-28T00:20:23Z)
- Self-correction: the first opportunity green sat too close to the hotspot in lightness, a ratio of 1.38. A lighter green gives 1.57, so the pair reads apart without colour vision. (2026-12-28T00:20:23Z)
- RED: U3 (code, 2026-12-28T00:22:09Z)
- GREEN: U3 (code, 2026-12-28T00:23:39Z)
- Done: U3 (code, inline, none, 2026-12-28T00:23:39Z)
- Choice: the picker replaces the select in the Stickies panel and its edit form, where the human asked. The board menu keeps its native select, which already shows the chosen kind's swatch. (2026-12-28T00:23:39Z)
- RED: U4 (code, 2026-12-28T00:24:29Z)
- GREEN: U4 (code, 2026-12-28T00:25:13Z)
- Done: U4 (code, inline, none, 2026-12-28T00:25:13Z)
- RED: U5 (test, 2026-12-28T00:27:39Z)
- U5 RED: the browser specs that choose a kind fail in Chromium. With the list open, getByLabel finds the picker and the list both. (2026-12-28T00:27:45Z)
- GREEN: U5 (test, 2026-12-28T00:33:06Z)
- U5 GREEN: book-notation.spec.ts and the seven changed spec files pass in Chromium on the agent's own servers, ports 1240 and 5180. (2026-12-28T00:33:06Z)
- Self-correction: a browser shot showed the edit form's kind options with row borders, since the sticky row rule matched them. The options now keep the option look. (2026-12-28T00:33:59Z)
- Done: U5 (test, inline, none, 2026-12-28T00:33:59Z)
- Complete: P2 (2026-12-28T00:34:04Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-28T00:34:04Z` |
| End | `2026-12-28T00:43:02Z` |
| Wall clock | `8` |
| Wall clock (s) | `538` |
| Model tier | primary |
| Skills loaded | ravintio-verify |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-correction: security-headers.spec.ts found two list items holding Order placed. The hidden rail guide sat in a rail list item, so the guides now sit outside the list. (2026-12-28T00:41:26Z)
- board-model 292 passed, canvas-web 611, agent-mcp 145, e2e vitest 169, and sync-server 462 with 100 skipped for PostgreSQL. Lint and types exit 0. (2026-12-28T00:41:53Z)
- Playwright in Chromium on ports 1240 and 5180: 43 of 62 tests pass. The 19 that fail also fail on main here, since they need port 1234, the other stack's theme, or media flags. (2026-12-28T00:41:53Z)
- The perf seed keeps its eight kinds, and this change leaves the scene code alone. The CI Performance gate measures it. (2026-12-28T00:41:58Z)
- Complete: P3 (2026-12-28T00:43:02Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-28T00:43:02Z` |
| End | `2026-12-28T00:54:56Z` |
| Wall clock | `11` |
| Wall clock (s) | `714` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P4 (2026-12-28T00:43:02Z)

- P4 closed: 2026-12-28T00:54:56Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `42` |
| Total wall clock (s) | `2545` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `3` |
| Phases skipped | `none` |
- CI duration: 632s (run 52196996922, 2026-12-28T01:04:33Z)
- Merged: PR #200 (2026-12-28T00:54:56Z)

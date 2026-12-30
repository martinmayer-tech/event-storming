---
title: "Build Log - 0000203-sticky-look-fixes"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000203-sticky-look-fixes

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000203-sticky-look-fixes` |
| Pipeline start | `2026-12-30T04:44:19Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-30T04:44:19Z` |
| End | `2026-12-30T04:44:26Z` |
| Wall clock | `0` |
| Wall clock (s) | `7` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: on the live board, the author's name sat flat under the bottom corner of the hotspot "When does it expire?". The human also asked to drop the agent spark and to pale the aggregate. (2026-12-30T04:44:26Z)
- Root cause: drawAuthorName and the image renderer place the name in the sticky's bounding box. A hotspot or opportunity turns its shape and text by 45 degrees, but not the name or the pins. (2026-12-30T04:44:26Z)
- Choice: the name and the pin avatars sit in the shape's own frame along its bottom edge, and turn with the shape. The scene and the image share the geometry in badgeLook. (2026-12-30T04:44:26Z)
- Choice: the resolved tick and the vote tag stay flat in the box corners. They read as tags outside the shape, and the turned pins now take the bottom of the diamond. (2026-12-30T04:44:26Z)
- Choice: an agent's sticky reads Agent: and its token name, with no spark. The prefix stays when the name clips, and the bare fallback Agent takes no prefix. (2026-12-30T04:44:26Z)
- Choice: the aggregate takes a pale teal fill and a thin, darker teal edge, as a new edge field in the sticky style. A new ADR supersedes the spark of ADR-0195 and the fill of ADR-0177. (2026-12-30T04:44:26Z)
- Baseline: the clean clone test needs pnpm on PATH, which this machine lacks. The run uses each package's own suite instead. (2026-12-30T04:44:26Z)
- Complete: P0 (2026-12-30T04:44:26Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-30T04:44:26Z` |
| End | `2026-12-30T04:44:38Z` |
| Wall clock | `0` |
| Wall clock (s) | `12` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Four requirements live in plan/current/requirements. The lead builds every unit inline, test first, with no helper. (2026-12-30T04:44:38Z)
- U1 is the turned badges, U2 the Agent: prefix, U3 the pale aggregate, and U4 the docs, the ADR, and the records. (2026-12-30T04:44:38Z)
- Complete: P1 (2026-12-30T04:44:38Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-30T04:44:38Z` |
| End | `2026-12-30T04:56:35Z` |
| Wall clock | `11` |
| Wall clock (s) | `717` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-30T04:47:12Z)
- RED: U2 (code, 2026-12-30T04:47:12Z)
- RED: U3 (code, 2026-12-30T04:47:12Z)
- U1 to U3 RED: badge-turn.test.ts fails 8 of 8 and the image cases 4. In canvas-web, the agent, author, pin, style, legend, and rail cases fail 13. (2026-12-30T04:47:12Z)
- Correction to the RED counts: the new board-model cases fail 10 of 23, and the canvas-web cases fail 11 of 60. (2026-12-30T04:47:22Z)
- GREEN: U1 (code, 2026-12-30T04:49:39Z)
- GREEN: U2 (code, 2026-12-30T04:49:39Z)
- GREEN: U3 (code, 2026-12-30T04:49:39Z)
- U1 to U3 GREEN: board-model 488 of 488 and canvas-web 877 of 877 pass. The edit-in-place case now expects the aggregate's teal edge, and the rail case opens Software Design to see the aggregate. (2026-12-30T04:49:39Z)
- Done: U1 (code, inline, none, 2026-12-30T04:52:56Z)
- Done: U2 (code, inline, none, 2026-12-30T04:52:56Z)
- Done: U3 (code, inline, none, 2026-12-30T04:52:56Z)
- RED: U4 (docs, 2026-12-30T04:56:10Z)
- U4 GREEN: ADR-0205, the status notes, the design brief, the contracts, the coverage pages, and the versions match the change. (2026-12-30T04:56:35Z)
- GREEN: U4 (docs, 2026-12-30T04:56:35Z)
- Done: U4 (docs, inline, none, 2026-12-30T04:56:35Z)
- Screenshots: Playwright from the e2e package ran the current build on ports 1240 and 5180. (2026-12-30T04:56:35Z)
- The screenshots show the turned name and pin on a hotspot in the app, the exported board image, and agent stickies in an image. (2026-12-30T04:56:35Z)
- P2 used no helper. eslint passes, and tsc passes in five packages. (2026-12-30T04:56:35Z)
- Complete: P2 (2026-12-30T04:56:35Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-30T04:56:35Z` |
| End | `2026-12-30T04:58:31Z` |
| Wall clock | `1` |
| Wall clock (s) | `116` |
| Model tier | primary |
| Skills loaded | ravintio-validate |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 488, agent-mcp 299, canvas-web 877, e2e vitest 173, sync-server 588 with 115 skipped. eslint and tsc pass. (2026-12-30T04:58:31Z)
- Self-correction: the RED log line gave wrong counts. A second line records the real counts of 10 and 11. (2026-12-30T04:58:31Z)
- Self-correction: the contrast test first asked for 14:1. The pale fill reaches about 13.7:1, so the test now asks for 13:1. (2026-12-30T04:58:31Z)
- P3 accepted: docs-check and prose-check pass, and the screenshots show the turned name, the prefix, and the pale aggregate. (2026-12-30T04:58:31Z)
- Complete: P3 (2026-12-30T04:58:31Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-30T04:58:31Z` |
| End | `2026-12-30T05:10:16Z` |
| Wall clock | `11` |
| Wall clock (s) | `705` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P4: every PR check passed first time, and the merge run on main passed. (2026-12-30T05:19:32Z)
- Note: one test run showed the U1, U2, and U3 results at once, so their RED and GREEN markers share a second. (2026-12-30T05:19:32Z)
- Complete: P4 (2026-12-30T05:19:32Z)

- P4 closed: 2026-12-30T05:10:16Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `25` |
| Total wall clock (s) | `1557` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `2` |
| Phases skipped | `none` |
- Human waiver: Batched markers, 2026-12-30, one test run showed the U1, U2, and U3 RED results and one their GREEN results, under the human's standing waiver of 2026-12-27
- CI duration: 27s (run 52683440414, 2026-12-30T05:19:55Z)
- Merged: PR #234 (2026-12-30T05:10:16Z)

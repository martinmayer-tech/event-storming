---
title: "Build Log - 0000205-formats-that-guide"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000205-formats-that-guide

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000205-formats-that-guide` |
| Pipeline start | `2026-12-30T06:33:17Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-30T06:33:17Z` |
| End | `2026-12-30T06:33:31Z` |
| Wall clock | `0` |
| Wall clock (s) | `14` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: the human asked why the workshop format is a mode at all. Backlog entry 0000205 holds the request. (2026-12-30T06:33:30Z)
- Choice: board-model holds one guide per format, with steps, a grammar, and hints. The app, the summary, and the MCP server read it. (2026-12-30T06:33:30Z)
- Choice: the Big Picture guide reuses six of the workshop steps, with their names and hints. The other two formats get their own steps. (2026-12-30T06:33:30Z)
- Choice: each step has a check on board data. The owner may also tick a step done, in a new guideDone workshop key. (2026-12-30T06:33:31Z)
- Choice: a hint counts what the grammar still lacks, such as events with no command. A sticky pairs by connector, event link, or distance. (2026-12-30T06:33:31Z)
- Choice: a kind outside the format shows a soft note in the edit menu, in the guide, and in add_stickies. Nothing refuses it. (2026-12-30T06:33:31Z)
- Choice: the stored format key, the routes, and their bodies stay. The workshop route gains guideDone, an added field. (2026-12-30T06:33:31Z)
- Baseline: the clean clone test needs pnpm on PATH, which this machine lacks. The run uses each package's own suite instead. (2026-12-30T06:33:31Z)
- Complete: P0 (2026-12-30T06:33:31Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-30T06:33:31Z` |
| End | `2026-12-30T06:33:45Z` |
| Wall clock | `0` |
| Wall clock (s) | `14` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Four requirements live in plan/current/requirements. The lead builds every unit inline, test first, with no helper. (2026-12-30T06:33:45Z)
- U1 is the guides in board-model, U2 the guide panel, U3 the agent text, and U4 the docs and records. (2026-12-30T06:33:45Z)
- P0 note: once every step meets its check or holds a tick, the guide offers the next format. Only a person's press switches it. (2026-12-30T06:33:45Z)
- Complete: P1 (2026-12-30T06:33:45Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-30T06:33:45Z` |
| End | `2026-12-30T07:01:51Z` |
| Wall clock | `28` |
| Wall clock (s) | `1686` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-30T06:36:25Z)
- GREEN: U1 (code, 2026-12-30T06:37:08Z)
- U1 GREEN: board-model passes 536 of 536. The workshop state case now expects guideDone as an empty list. (2026-12-30T06:37:08Z)
- RED: U2 (code, 2026-12-30T06:39:39Z)
- GREEN: U2 (code, 2026-12-30T06:40:33Z)
- U2 GREEN: format-guide.test.tsx passes 7 of 7, and canvas-web passes 895 of 895. The dock case now lists the Guide button. (2026-12-30T06:40:33Z)
- RED: U3 (code, 2026-12-30T06:41:17Z)
- GREEN: U3 (code, 2026-12-30T06:43:51Z)
- U3 GREEN: agent-mcp passes 313 of 313. Three stub cases read the write before the format read, and the vote case reads the Vote line. (2026-12-30T06:43:51Z)
- RED: U4 (docs, 2026-12-30T06:52:01Z)
- Done: U1 (code, inline, none, 2026-12-30T06:55:53Z)
- Done: U2 (code, inline, none, 2026-12-30T06:55:53Z)
- Done: U3 (code, inline, none, 2026-12-30T06:55:53Z)
- Self-review: the next format offer sat below the steps, and the side panel drew its button white on white. It now sits first with an accent fill. (2026-12-30T06:55:54Z)
- format-guide.spec.ts passes in Chromium on ports 1240 and 5180, with the chrome, axe, workshop, reactions, and tutorial specs. One voice case fails on main too. (2026-12-30T06:55:54Z)
- GREEN: U4 (docs, 2026-12-30T07:01:51Z)
- Done: U4 (docs, inline, none, 2026-12-30T07:01:51Z)
- P2 used no helper. eslint passes, and tsc passes in five packages. The shot spec ran again after the offer text changed to active voice. (2026-12-30T07:01:51Z)
- Complete: P2 (2026-12-30T07:01:51Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-30T07:01:51Z` |
| End | `2026-12-30T07:01:51Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-validate |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 536, agent-mcp 313, canvas-web 895, e2e vitest 173, sync-server 598 with 115 skipped. eslint and tsc pass. (2026-12-30T07:01:51Z)
- Self-correction: a P0 log line used a passive verb, and the script refused it. A P1 line replaced it. (2026-12-30T07:01:51Z)
- Self-correction: the Guide button's name took in its hidden progress text. The description now sits outside the button. (2026-12-30T07:01:51Z)
- Self-correction: the next format offer sat below the fold with an unreadable button. It now leads the panel with an accent fill. (2026-12-30T07:01:51Z)
- P3 accepted: docs-check and prose-check pass. The screenshots show each format's guide, the next format offer, and the soft note. (2026-12-30T07:01:51Z)
- Complete: P3 (2026-12-30T07:01:51Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-30T07:01:51Z` |
| End | `2026-12-30T07:09:28Z` |
| Wall clock | `7` |
| Wall clock (s) | `457` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P4: every PR check passed on the first run, with no stalled browser install. (2026-12-30T07:12:49Z)
- Note: one test run showed the U1 to U3 results, so their Done markers share a second, as do the U4 GREEN and Done markers. (2026-12-30T07:12:49Z)
- Complete: P4 (2026-12-30T07:12:49Z)

- P4 closed: 2026-12-30T07:09:28Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `36` |
| Total wall clock (s) | `2171` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `3` |
| Phases skipped | `none` |
- CI duration: 27s (run 52699515069, 2026-12-30T07:16:42Z)
- Merged: PR #238 (2026-12-30T07:09:28Z)

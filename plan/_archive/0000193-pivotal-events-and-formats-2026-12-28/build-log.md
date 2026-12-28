---
title: "Build Log - 0000193-pivotal-events-and-formats"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000193-pivotal-events-and-formats

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000193-pivotal-events-and-formats` |
| Pipeline start | `2026-12-28T18:48:19Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-28T18:48:19Z` |
| End | `2026-12-28T18:48:53Z` |
| Wall clock | `0` |
| Wall clock (s) | `34` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: the human said that phases and pivotal events differ, and asked to follow the book for both. Row 0000193 extends the nineteenth goal. (2026-12-28T18:48:43Z)
- Choice: Big Picture, Process Modelling, and Software Design become workshop formats in every text a person or agent reads. The stored Yjs key stays phase. (2026-12-28T18:48:43Z)
- Choice: new REST routes GET and PUT /format take { format }. The /phase routes and the list field phase stay as deprecated aliases. (2026-12-28T18:48:43Z)
- Choice: new MCP tools get_format and set_format. get_phase and set_phase stay, marked deprecated in their descriptions. (2026-12-28T18:48:43Z)
- Choice: the canvas file stays version 2 and writes workshopFormat, since the key format already names the file type. Import still reads phase. (2026-12-28T18:48:43Z)
- Choice: a pivotal event carries no phase label. The lane shows the event text above its line, and the label editor goes. (2026-12-28T18:48:43Z)
- Choice: old pivotalLabel values stay readable by the schema but no reader shows them. Any write to the pivotal flag deletes a stale label. (2026-12-28T18:48:43Z)
- Choice: pivotalLabel on add and update and set_pivotal_label stay accepted. A label still marks the event pivotal, and the server drops its text. (2026-12-28T18:48:48Z)
- Choice: phases show as unnamed spans with faint alternating shade between pivotal lines in the lane. The summary names spans by their bounding events. (2026-12-28T18:48:48Z)
- Choice: the lane gets a surface band with a border and starts right of the tool rail. It shows whenever the board holds a pivotal event, with edge counts for events off screen. (2026-12-28T18:48:53Z)
- Choice: arrows from a pivotal event to downstream frames stay out. The connectors feature already draws them, so the changelog notes the deviation. (2026-12-28T18:48:53Z)
- Complete: P0 (2026-12-28T18:48:53Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-28T18:49:11Z` |
| End | `2026-12-28T18:49:11Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Seven requirements live in plan/current/requirements. The lead builds U1 and U2 in board-model first, test first. (2026-12-28T18:49:11Z)
- Helpers then build one area each, in parallel, in the main folder. U3 is the format routes, U4 the MCP tools, U5 the format UI, and U6 the lane. (2026-12-28T18:49:11Z)
- U7 is the docs, the ADR, and the records, which the lead writes after the helpers finish. (2026-12-28T18:49:11Z)
- Complete: P1 (2026-12-28T18:49:11Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-28T18:49:16Z` |
| End | `2026-12-28T19:18:47Z` |
| Wall clock | `29` |
| Wall clock (s) | `1771` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `3` |
| MCP calls | `0` |
| Parallel task batches | `1` |
| Notes | `none` |
- RED: U1 (code, 2026-12-28T18:50:05Z)
- RED: U2 (code, 2026-12-28T18:50:05Z)
- U1 and U2 RED: formats-pivotal.test.ts fails 12 of 13. No format names exist, the file writes phase, and the model keeps and shows the pivotal label. (2026-12-28T18:50:05Z)
- GREEN: U1 (code, 2026-12-28T18:53:00Z)
- GREEN: U2 (code, 2026-12-28T18:53:00Z)
- U1 and U2 GREEN: formats-pivotal.test.ts passes 13 of 13, and board-model passes 416. The old phase names stay as aliases, and older label tests follow ADR-0198. (2026-12-28T18:53:00Z)
- Done: U1 (code, inline, none, 2026-12-28T18:53:00Z)
- Done: U2 (code, inline, none, 2026-12-28T18:53:00Z)
- RED: U3 (code, 2026-12-28T18:53:55Z)
- U3 RED: format-api.test.ts fails 4 of 5. No format route exists, and the canvas list holds no format. The pivotal body case passes, as U2 parses it. (2026-12-28T18:53:55Z)
- GREEN: U3 (code, 2026-12-28T18:59:56Z)
- U3 GREEN: format-api.test.ts passes 5 of 5, and sync-server passes 575 with 115 skipped. OpenAPI marks the phase routes deprecated, and the agent API guide lists the format routes. (2026-12-28T18:59:56Z)
- Done: U3 (code, inline, none, 2026-12-28T18:59:56Z)
- RED: U5 (code, 2026-12-28T19:03:26Z)
- U5 RED: format-select, canvas-home, tutorial, board-chrome, canvas-page and tutorial-panel tests fail 14 of 162. The app still names the setting Phase. (2026-12-28T19:03:26Z)
- RED: U6 (code, 2026-12-28T19:03:33Z)
- U6 RED: pivotal-lane.test.tsx fails 9 of 16. The lane still shows phase labels and has no band, edge marks, or spans. (2026-12-28T19:03:33Z)
- RED: U4 (code, 2026-12-28T19:05:12Z)
- U4 RED: agent-mcp tests fail 26 of 277. The format tools, the spans summary, and the new pivotal wording do not exist yet. (2026-12-28T19:05:12Z)
- GREEN: U6 (code, 2026-12-28T19:06:17Z)
- U6 GREEN: pivotal-lane.test.tsx passes 16 of 16. The canvas-web suite passes 866 of 866, and tsc and eslint report no errors. (2026-12-28T19:06:17Z)
- GREEN: U5 (code, 2026-12-28T19:08:45Z)
- U5 GREEN: the same tests pass 162 of 162, and canvas-web passes 866 of 866. The top bar now names the switch Workshop format. (2026-12-28T19:08:45Z)
- GREEN: U4 (code, 2026-12-28T19:10:47Z)
- U4 GREEN: agent-mcp tests pass 277 of 277. The format tools, the unnamed phase spans, and the deprecated label paths work. (2026-12-28T19:10:47Z)
- Done: U4 (code, inline, none, 2026-12-28T19:11:16Z)
- Done: U5 (code, inline, none, 2026-12-28T19:11:16Z)
- Done: U6 (code, inline, none, 2026-12-28T19:11:16Z)
- RED: U7 (docs, 2026-12-28T19:18:38Z)
- U7 RED: docs-check found 3 breaches in the agent API guide, and no ADR-0198 existed for the docs that cite it. (2026-12-28T19:18:38Z)
- GREEN: U7 (docs, 2026-12-28T19:18:47Z)
- U7 GREEN: ADR-0198 written, the README and contracts updated, and docs-check and prose-check pass. (2026-12-28T19:18:47Z)
- Done: U7 (docs, inline, none, 2026-12-28T19:18:47Z)
- P2 used three helpers: MCP tools, format UI, and the lane. The lead built U1 to U3 and U7. (2026-12-28T19:18:47Z)
- Complete: P2 (2026-12-28T19:18:47Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-28T19:18:47Z` |
| End | `2026-12-28T19:18:47Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 416, agent-mcp 277, canvas-web 866, e2e vitest 173, sync-server 575 with 115 PostgreSQL and Keycloak cases skipped. (2026-12-28T19:18:47Z)
- P3 accepted: lint and types pass, docs-check and prose-check pass, and no suite holds stale phase label text outside negative checks. (2026-12-28T19:18:47Z)
- Complete: P3 (2026-12-28T19:18:47Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-28T19:18:47Z` |
| End | `2026-12-28T19:27:41Z` |
| Wall clock | `8` |
| Wall clock (s) | `534` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P4 (2026-12-28T19:31:12Z)

- P4 closed: 2026-12-28T19:27:41Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `39` |
| Total wall clock (s) | `2362` |
| Total agents spawned | `3` |
| Total MCP calls | `0` |
| Phases using parallelism | `1` |
| Primary tier agent calls | `3` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- CI duration: 27s (run 52367193448, 2026-12-28T19:31:23Z)
- Merged: PR #220 (2026-12-28T19:27:41Z)

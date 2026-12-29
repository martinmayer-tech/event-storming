---
title: "Build Log - 0000199-pivotal-boundaries"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000199-pivotal-boundaries

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000199-pivotal-boundaries` |
| Pipeline start | `2026-12-29T01:46:25Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-29T01:46:25Z` |
| End | `2026-12-29T01:49:29Z` |
| Wall clock | `3` |
| Wall clock (s) | `184` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: the human said the Pivotal events lane is not a lane and does not follow the book. Row 0000199 extends the nineteenth goal. (2026-12-29T01:49:23Z)
- Choice: the header strip, its phase shading, and its edge marks go. The Pivotal events panel stays as the list, and a click centres the event. (2026-12-29T01:49:23Z)
- Choice: each pivotal event draws a dashed dark grey line at its sticky's centre. It runs from the top to the bottom of the culled area. (2026-12-29T01:49:29Z)
- Choice: the line is 2 screen pixels wide with 10 pixel dashes and 6 pixel gaps, so it reads at 25 percent zoom. It takes no press. (2026-12-29T01:49:29Z)
- Choice: the line uses the muted text token, #5b616b. The tape uses the accent token, #2f5bd3, 10 canvas pixels tall under the sticky. (2026-12-29T01:49:29Z)
- Choice: the app has one theme today, so both colours come from tokens.css and the ADR says so. (2026-12-29T01:49:29Z)
- Choice: a connector runs from a sticky to a sticky or a frame. The selection bar, add_connector, and add_stickies accept a frame end. (2026-12-29T01:49:29Z)
- Choice: deleting a frame deletes the connectors to it, as deleting a sticky does today. (2026-12-29T01:49:29Z)
- Choice: lane tabs start right of the measured tool rail, with the old 112 pixel place as the least. (2026-12-29T01:49:29Z)
- Choice: ADR-0199 supersedes the lane part of ADR-0198. The phase spans in the board summary stay. (2026-12-29T01:49:29Z)
- Complete: P0 (2026-12-29T01:49:29Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-29T01:49:42Z` |
| End | `2026-12-29T01:49:47Z` |
| Wall clock | `0` |
| Wall clock (s) | `5` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Six requirements live in plan/current/requirements. The lead builds every unit inline, test first, with no helper. (2026-12-29T01:49:42Z)
- U1 is the boundary line and tape, and U2 the strip removal. U3 is frame connectors in the model, server, and MCP. (2026-12-29T01:49:47Z)
- U4 is frame connectors in the page, U5 the lane tab fix, and U6 the docs, the ADR, and the records. (2026-12-29T01:49:47Z)
- Complete: P1 (2026-12-29T01:49:47Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-29T01:50:54Z` |
| End | `2026-12-29T02:13:05Z` |
| Wall clock | `22` |
| Wall clock (s) | `1331` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-29T01:51:07Z)
- RED: U2 (code, 2026-12-29T01:51:07Z)
- U1 and U2 RED: pivotal-boundaries.test.tsx and pivotal-events.test.tsx fail 9. No tape or dashed line exists, and the strip still shows. (2026-12-29T01:51:07Z)
- GREEN: U1 (code, 2026-12-29T01:52:20Z)
- GREEN: U2 (code, 2026-12-29T01:52:21Z)
- U1 and U2 GREEN: the same tests pass 13 of 13. Each pivotal event draws a tape strip and a dashed line, and the strip is gone. (2026-12-29T01:52:21Z)
- Done: U1 (code, inline, none, 2026-12-29T01:52:31Z)
- Done: U2 (code, inline, none, 2026-12-29T01:52:32Z)
- RED: U3 (code, 2026-12-29T01:53:59Z)
- U3 RED: frame-connectors.test.ts fails 5 of 7, the frame connector route case fails, and frame-connector-tools.test.ts fails 2 of 2. (2026-12-29T01:53:59Z)
- GREEN: U3 (code, 2026-12-29T01:56:48Z)
- U3 GREEN: board-model passes 423, agent-mcp 279, and sync-server 576 with 115 skipped. A connector may end at a frame. (2026-12-29T01:56:48Z)
- Done: U3 (code, inline, none, 2026-12-29T01:56:49Z)
- Change: the human removed the tape mark. The dashed dark grey line stands in for the book's tape, so the canvas draws no coloured strip. (2026-12-29T01:56:49Z)
- Change: the human said swimlanes are optional and arrows are rare. The boundary line spans the whole board, with or without lanes. (2026-12-29T01:58:43Z)
- Change: the human dropped frame connectors. The lead reverted U3 and its tests, so no connector may end at a frame. (2026-12-29T01:58:48Z)
- Change: U4 becomes the agent guidance. The prompts and method guide treat a freeform timeline as the norm, with rare lanes and arrows. (2026-12-29T01:58:48Z)
- Change: the human asked that text stay on each sticky, and that diagonal stickies turn their text with the shape. U6 and U7 cover them. (2026-12-29T01:59:26Z)
- U8 is now the docs, the ADR, and the records. (2026-12-29T01:59:27Z)
- RED: U4 (code, 2026-12-29T01:59:54Z)
- U4 RED: freeform-guidance.test.ts fails 4 of 4 and pivotal-tools.test.ts fails 1. The guidance still pairs pivotal events with lanes. (2026-12-29T01:59:54Z)
- GREEN: U4 (code, 2026-12-29T02:00:44Z)
- U4 GREEN: agent-mcp passes 281 of 281. The prompts and method guide keep lanes and arrows rare, and add_pivotal_event names the boundary line. (2026-12-29T02:00:44Z)
- Done: U4 (code, inline, none, 2026-12-29T02:00:44Z)
- RED: U5 (code, 2026-12-29T02:01:35Z)
- U5 RED: lane-tabs.test.tsx fails 1 of 2. A tab stays at 112 pixels when the rail reaches 140. (2026-12-29T02:01:35Z)
- GREEN: U5 (code, 2026-12-29T02:02:34Z)
- U5 GREEN: lane-tabs.test.tsx passes 2 of 2, and canvas-web passes 858. The scene measures the rail and starts each tab right of it. (2026-12-29T02:02:34Z)
- Done: U5 (code, inline, none, 2026-12-29T02:02:34Z)
- RED: U6 (code, 2026-12-29T02:04:05Z)
- RED: U7 (code, 2026-12-29T02:04:05Z)
- U6 and U7 RED: sticky-text-fit.test.tsx fails to load. No fit rule, text frame, or turned label exists yet. (2026-12-29T02:04:05Z)
- GREEN: U6 (code, 2026-12-29T02:06:04Z)
- GREEN: U7 (code, 2026-12-29T02:06:04Z)
- U6 and U7 GREEN: sticky-text-fit.test.tsx passes 7 of 7, and canvas-web passes 865. Text fits its shape, and diagonal labels turn 45 degrees. (2026-12-29T02:06:04Z)
- Done: U6 (code, inline, none, 2026-12-29T02:06:04Z)
- Done: U7 (code, inline, none, 2026-12-29T02:06:04Z)
- RED: U8 (code, 2026-12-29T02:06:25Z)
- Change: the human asked agents to keep sticky text concise. U8 is that guidance, and U9 is now the docs, the ADR, and the records. (2026-12-29T02:06:25Z)
- U8 RED: freeform-guidance.test.ts fails 2 of 6. No prompt or tool asks for short sticky text. (2026-12-29T02:06:25Z)
- GREEN: U8 (code, 2026-12-29T02:06:56Z)
- U8 GREEN: agent-mcp passes 283 of 283. Every prompt, the method guide, add_sticky, and add_stickies ask for short sticky text. (2026-12-29T02:06:56Z)
- Done: U8 (code, inline, none, 2026-12-29T02:06:56Z)
- RED: U9 (docs, 2026-12-29T02:12:25Z)
- GREEN: U9 (docs, 2026-12-29T02:12:57Z)
- U9 GREEN: ADR-0199 written, ADR-0198 marked partly superseded, and the README, contracts, and coverage docs updated. docs-check and prose-check pass. (2026-12-29T02:12:57Z)
- Done: U9 (docs, inline, none, 2026-12-29T02:12:57Z)
- P2 used no helper. The human changed the scope three times during P2, and each change has its own line above. (2026-12-29T02:13:05Z)
- Complete: P2 (2026-12-29T02:13:05Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-29T02:13:05Z` |
| End | `2026-12-29T02:17:08Z` |
| Wall clock | `4` |
| Wall clock (s) | `243` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 416, agent-mcp 283, canvas-web 865, e2e vitest 173, sync-server 575 with 115 skipped. Local Playwright passed board-objects.spec.ts. (2026-12-29T02:17:07Z)
- P3 accepted: lint and types pass, docs-check and prose-check pass, and no suite holds the lane strip outside negative checks. (2026-12-29T02:17:07Z)
- Complete: P3 (2026-12-29T02:17:08Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-29T02:17:08Z` |
| End | `2026-12-29T02:27:09Z` |
| Wall clock | `10` |
| Wall clock (s) | `601` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P4 (2026-12-29T02:27:45Z)

- P4 closed: 2026-12-29T02:27:09Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `40` |
| Total wall clock (s) | `2444` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `2` |
| Phases skipped | `none` |
- CI duration: 464s (run 52431964849, 2026-12-29T02:27:52Z)
- Merged: PR #223 (2026-12-29T02:27:09Z)

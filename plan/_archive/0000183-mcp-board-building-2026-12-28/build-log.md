---
title: "Build Log - 0000183-mcp-board-building"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000183-mcp-board-building

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000183-mcp-board-building` |
| Pipeline start | `2026-12-28T07:46:03Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-28T07:46:03Z` |
| End | `2026-12-28T07:47:24Z` |
| Wall clock | `1` |
| Wall clock (s) | `81` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: GOAL19 items 13 and 14 as bundle 4. Agent token admin, team tokens, and the token label change join them under the 0000183 run. (2026-12-28T07:47:57Z)
- Note: the first scope line failed the prose check, so this one carries a later time. (2026-12-28T07:47:57Z)
- Read first: the MCP already has tools for stickies, lanes, frames, connectors, the phase, the name, chat, history, changes, presence, and the workshop.
- Labels, opportunities, value, hotspot status, and validated ticks already pass through add_sticky and update_sticky. (2026-12-28T07:47:24Z)
- Choice: board-model gains a batch sticky field, a UUID that marks stickies an agent added in one call, and a pure timeline layout. Events run left to right in the given order, and other kinds stack near their event. (2026-12-28T07:47:24Z)
- Choice: a new sticky-batches route adds up to 200 stickies in one transaction with the caller as author. Each batch of 20 stickies counts as one write against the rate limit, and the canvas cap holds. (2026-12-28T07:47:24Z)
- Choice: the board shows a review bar for each pending batch. Keep clears the batch mark and Undo deletes the batch, each in one transaction. (2026-12-28T07:47:24Z)
- Choice: the MCP gains add_stickies, get_board_summary, create_board, list_boards, and open_board. EVENT_STORMING_CANVAS turns optional, so a team token can start with no board. (2026-12-28T07:47:24Z)
- Choice: MCP prompts cover six workshop steps. Resources give a method guide in our own words and the live board summary. (2026-12-28T07:47:24Z)
- Choice: team tokens live in agent_tokens with no canvas and a team scope. They create boards that their issuer owns, and they reach only those boards with their own role. They never act as owner. (2026-12-28T07:47:24Z)
- Choice: team routes under /api/v1/team/agent-tokens let Owners and Admins list every token, issue team tokens, and revoke any token. Revoking closes every connection of the token at once. (2026-12-28T07:47:24Z)
- Choice: the admin centre gains an Agent tokens page at /team/agent-tokens. The Share panel and the page read Agent token name and Token permission. ADR-0194 records all choices. (2026-12-28T07:47:24Z)
- Complete: P0 (2026-12-28T07:47:24Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-28T07:47:24Z` |
| End | `2026-12-28T07:47:24Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Ten requirements. U1 is the board-model batch and layout. U2 is the token store, the migration, and the caller resolver. The lead builds both first. (2026-12-28T07:47:45Z)
- Helpers then build U3 the server routes, U4 the MCP tools, U5 the MCP prompts, U6 the review bar, and U7 the Agent tokens page. (2026-12-28T07:47:45Z)
- U8 is the browser spec, U9 the connection docs and records, and U10 the bundle 5 path from a team token to a built board. (2026-12-28T07:47:45Z)
- Note: the first try at these three plan lines failed the prose check, so they carry a later time. (2026-12-28T07:47:45Z)
- Complete: P1 (2026-12-28T07:47:24Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-28T07:47:24Z` |
| End | `2026-12-28T08:27:19Z` |
| Wall clock | `39` |
| Wall clock (s) | `2395` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Log fix: the line script adds its own time, so the first P0 and P1 lines carried two times and a second Complete line. The lead removed the extra times and the duplicate Complete lines, and kept each original marker and time. (2026-12-28T07:47:57Z)
- Baseline on main at 1bd961c: board-model 352, canvas-web 750, agent-mcp 153, e2e vitest 173, and sync-server 476 with 100 skipped for PostgreSQL. (2026-12-28T07:48:55Z)
- RED: U1 (code, 2026-12-28T07:48:55Z)
- U1 RED: agent-batch.test.ts fails 14 of 14. No batch field, batch parser, timeline layout, or keep and undo exists. (2026-12-28T07:48:55Z)
- GREEN: U1 (code, 2026-12-28T07:50:01Z)
- U1 GREEN: board-model passes 366, and its types check. The batch field joins the sticky fields with a UUID check. Exports leave it out. (2026-12-28T07:50:01Z)
- Done: U1 (code, inline, none, 2026-12-28T07:50:01Z)
- U1 correction: the GREEN line said the types check before tsc finished. tsc then refused one test call to exportCanvas. The lead passed the canvas id, and tsc and the 14 tests now pass. (2026-12-28T07:50:12Z)
- RED: U2 (code, 2026-12-28T07:51:26Z)
- U2 RED: team-agent-tokens-store.test.ts fails 21 of 21 on memory and on a local PostgreSQL 16. No team scope, listAll, revokeAny, or addCanvas exists. (2026-12-28T07:51:26Z)
- GREEN: U2 (code, 2026-12-28T07:55:34Z)
- U2 GREEN: sync-server passes 589 with 8 skipped against a local PostgreSQL 16, and its types check. Migration 010 adds the team scope and agent_token_canvases. (2026-12-28T07:55:34Z)
- U2 test edits: three older token tests expect the scope and boards fields. The handover test reads the new revoked shape, and the storage test lists migration 010. (2026-12-28T07:55:39Z)
- Done: U2 (code, inline, none, 2026-12-28T07:55:39Z)
- Stubs: server.ts registers board, batch, summary, and facilitation modules, each an empty file for its helper. (2026-12-28T07:56:28Z)
- RED: U3 (code, 2026-12-28T08:04:58Z)
- U3 RED: the two new sync-server files fail 30 of 30, with 1 PostgreSQL case skipped. The team token routes, board creation, and sticky-batches answer 404. A helper wrote them. (2026-12-28T08:04:58Z)
- RED: U4 (code, 2026-12-28T08:05:05Z)
- U4 RED: board-tools.test.ts fails 18 of 20. The canvas is still required, and create_board, list_boards, open_board, and add_stickies do not exist. Two guard cases pass. A helper wrote it. (2026-12-28T08:05:05Z)
- RED: U5 (code, 2026-12-28T08:05:14Z)
- U5 RED: summary.test.ts and facilitation.test.ts fail at import, so none of 26 tests run. No summary, prompts, resources, or method guide exist. A helper wrote them. (2026-12-28T08:05:14Z)
- RED: U6 (code, 2026-12-28T08:05:21Z)
- U6 RED: agent-batch-bar.test.tsx fails 10 of 12. The board has no Agent changes region. Two guard cases pass. A helper wrote it. (2026-12-28T08:05:21Z)
- RED: U7 (code, 2026-12-28T08:05:28Z)
- U7 RED: agent-tokens-page.test.tsx fails at import, and share-panel.test.tsx fails 10 of 32 on the new labels. No Agent tokens page or team token client exists. A helper wrote them. (2026-12-28T08:05:28Z)
- GREEN: U6 (code, 2026-12-28T08:07:58Z)
- U6 GREEN: agent-batch-bar.test.tsx passes 12 of 12. Keep and Undo each run in one transaction, and one Ctrl+Z brings an undone batch back. Viewers see the rows without buttons. (2026-12-28T08:07:58Z)
- RED: U8 (code, 2026-12-28T08:08:09Z)
- U8 RED: agent-tokens-batches.spec.ts fails 2 of 2 in local Chromium on ports 1240 and 5180. The Team page has no Agent tokens link, and /team/agent-tokens shows no page. (2026-12-28T08:08:09Z)
- GREEN: U5 (code, 2026-12-28T08:08:29Z)
- U5 GREEN: summary.test.ts and facilitation.test.ts pass 26 of 26. Six prompts, two resources, and get_board_summary register. Two older tool-count tests wait for U4. (2026-12-28T08:08:29Z)
- GREEN: U7 (code, 2026-12-28T08:08:48Z)
- U7 GREEN: agent-tokens-page.test.tsx and share-panel.test.tsx pass 56 of 56. The Share panel reads Agent token name and Token permission, and 22 end-to-end label strings follow. (2026-12-28T08:08:48Z)
- GREEN: U4 (code, 2026-12-28T08:09:12Z)
- U4 GREEN: board-tools.test.ts passes 20 of 20 and its types check. The helper fixed two timing waits in its own tests and let one refusal read 401. Four tool-count tests now read 33. (2026-12-28T08:09:12Z)
- Done: U4 (code, inline, none, 2026-12-28T08:09:18Z)
- Done: U5 (code, inline, none, 2026-12-28T08:09:19Z)
- Done: U6 (code, inline, none, 2026-12-28T08:09:19Z)
- Done: U7 (code, inline, none, 2026-12-28T08:09:19Z)
- RED: U9 (code, 2026-12-28T08:10:12Z)
- U9 RED: docs.test.ts fails 4 of 11. The MCP guide names 28 tools, no prompts or resources, no team tokens, and no Claude Code or Claude Desktop setup. (2026-12-28T08:10:12Z)
- GREEN: U9 (code, 2026-12-28T08:11:35Z)
- U9 GREEN: docs.test.ts passes 11 of 11. The MCP guide covers team tokens, agent batches, prompts, resources, and Claude Code and Claude Desktop setup for a deployed server. (2026-12-28T08:11:35Z)
- U9 test edit: the host config test now expects the URL and token only, as a team token needs no canvas. The manifest lists the five new sections and allows 3,500 words. (2026-12-28T08:11:35Z)
- U10 note: bundle5-path.test.ts passed on its first run, so it has no RED. U4 and U5 had already built each piece it checks. It is a check of the whole path, not new code. (2026-12-28T08:12:18Z)
- U10: the test starts the bin over stdio from another folder with a team token and no canvas. It creates a board, reads seed_timeline, adds a batch, a lane, and a connector, and reads the summary. (2026-12-28T08:12:18Z)
- Done: U9 (code, inline, none, 2026-12-28T08:12:18Z)
- ADR-0194 records the batch model, the layout, the review bar, the MCP tools, prompts, and resources, and team tokens. (2026-12-28T08:12:57Z)
- GREEN: U3 (code, 2026-12-28T08:14:55Z)
- U3 GREEN: the two sync-server files pass 31 of 31 against a local PostgreSQL 16. Revoking a team token closes its Yjs and event stream connections on both boards in under 1 second. (2026-12-28T08:14:55Z)
- U3 test edits: canvas-home.test.ts now expects 403 team-token-only for a person who posts to the list route. The helper fixed one close count in its own timing test. (2026-12-28T08:14:55Z)
- Done: U3 (code, inline, none, 2026-12-28T08:15:00Z)
- U8 local run: both cases still fail here, now because the local Keycloak answers the team API with a directory error. The Team page shows that error, so CI must judge U8. (2026-12-28T08:26:58Z)
- Records: a helper bumped five component versions, set the product to 0.42.0, and updated coverage counts, contracts, the README, and the agent API guide. (2026-12-28T08:27:19Z)
- Complete: P2 (2026-12-28T08:27:19Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-28T08:27:19Z` |
| End | `2026-12-28T08:33:09Z` |
| Wall clock | `5` |
| Wall clock (s) | `350` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Log fix: the lead wrote Complete: P2 by hand before close wrote it too. The lead removed the hand-written copy and kept the time. (2026-12-28T08:30:27Z)
- P3: every Vitest suite passes. board-model 366, canvas-web 778, agent-mcp 201, e2e 173, and sync-server 516 with 112 skipped. (2026-12-28T08:32:39Z)
- P3: with the local PostgreSQL, sync-server passed 619 of 628 with 8 skipped. message-pace.test.ts failed once under load, then passed 8 of 8 alone twice. U3's helper saw 620 pass on the same tree. (2026-12-28T08:32:39Z)
- P3: lint and all five type checks exit 0. prose-check and docs-check exit 0. (2026-12-28T08:32:39Z)
- P3: the browser spec waits for CI, as the local Keycloak refuses the team API. Its GREEN marker follows the CI run. (2026-12-28T08:32:40Z)
- Complete: P3 (2026-12-28T08:33:09Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-28T08:33:09Z` |
| End | `2026-12-28T08:49:21Z` |
| Wall clock | `16` |
| Wall clock (s) | `972` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P4 note: P2 spawned six helpers, five for U3 to U7 and one for the records. The P2 block closed with its default agent count of 0. (2026-12-28T08:33:09Z)
- CI fix: Chromium failed U8 at the Share step, which read the dialog before it opened. The spec now waits for the Agents region and uses openAgentForm, as the other specs do. (2026-12-28T08:41:25Z)
- GREEN: U8 (code, 2026-12-28T08:48:33Z)
- U8 GREEN: CI passed agent-tokens-batches.spec.ts in Chromium, Firefox, and WebKit on PR 211, and every other check passed. (2026-12-28T08:48:33Z)
- Done: U8 (code, inline, none, 2026-12-28T08:48:33Z)
- U10 carries no Done marker. The marker script needs a RED first, and U10 never failed. bundle5-path.test.ts counts as a check of U4 and U5. (2026-12-28T08:49:18Z)
- Complete: P4 (2026-12-28T08:52:58Z)

- P4 closed: 2026-12-28T08:49:21Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `63` |
| Total wall clock (s) | `3798` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `2` |
| Phases skipped | `none` |
- CI duration: 22s (run 52258865282, 2026-12-28T08:53:13Z)
- Merged: PR #211 (2026-12-28T08:49:21Z)

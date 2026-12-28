---
title: "Build Log - 0000191-mcp-feedback-fixes"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000191-mcp-feedback-fixes

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000191-mcp-feedback-fixes` |
| Pipeline start | `2026-12-28T14:05:43Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-28T14:05:43Z` |
| End | `2026-12-28T14:07:21Z` |
| Wall clock | `1` |
| Wall clock (s) | `98` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: bundle 6 fixes the bundle 5 trial findings. It covers backlog entries 0000187 to 0000190 and the queued token expiry brief. (2026-12-28T14:07:13Z)
- Backlog: the human asked to file the four drafts. The run reserved 0000187 to 0000190 and filed them as open entries. The records PR takes them out as done. (2026-12-28T14:07:13Z)
- Choice: an agent batch holds stickies, lanes, frames, and connectors. Each object keeps the batch id for good, so the batch no longer waits for review. (2026-12-28T14:07:13Z)
- Choice: the history panel lists each batch, and its undo deletes everything the batch holds in one transaction. (2026-12-28T14:07:13Z)
- Choice: connectors in a batch name their ends by a client key from the same batch, or by an existing sticky id. (2026-12-28T14:07:14Z)
- Choice: a batch sticky names its lane by a lane key of the same batch, or by the name of a lane on the board. Each lane gets its own row. (2026-12-28T14:07:21Z)
- Choice: events keep one time order across all lanes, so each event takes its own column. People and systems stack above their event, and other linked kinds below. (2026-12-28T14:07:21Z)
- Choice: a pivotal event gets an empty column after it. Its own linked stickies below sit in that column, so the dotted line runs clear down the board. (2026-12-28T14:07:21Z)
- Choice: the phase label lives on the sticky as pivotalLabel, 1 to 80 code points. Clearing the pivotal flag clears the label in the same write. (2026-12-28T14:07:21Z)
- Choice: a board token on a team-only route gets 403 team-token-required. The MCP error names the team token and the Agent tokens page. (2026-12-28T14:07:21Z)
- Choice: arrange_board and Tidy up share one layout function in board-model. The server applies it through a new arrange route in one transaction. (2026-12-28T14:07:21Z)
- Choice: author names replace the colour strip. The scene draws a name only for stickies on screen, and only when the name or the zoom band changes. (2026-12-28T14:07:21Z)
- Choice: token expiry takes 6 to 8760 hours or one of eleven named choices. The old days field maps to hours, and the default is 7 days. (2026-12-28T14:07:21Z)
- Complete: P0 (2026-12-28T14:07:21Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-28T14:07:52Z` |
| End | `2026-12-28T14:08:00Z` |
| Wall clock | `0` |
| Wall clock (s) | `8` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Nine requirements in plan/current/requirements. The lead builds the shared pieces first, test first: U1 the batch model, U2 the batch route, U3 author names, and U4 the pivotal lane. (2026-12-28T14:07:52Z)
- Nine requirements live in plan/current/requirements. The lead first builds the shared pieces, test first. (2026-12-28T14:08:00Z)
- U1 is the batch model, U2 the batch route, U3 the author names on stickies, and U4 the pivotal line and lane. (2026-12-28T14:08:00Z)
- Helpers then build one area each, in parallel, in the main folder. U5 is the MCP tools, U6 agent batches, U7 tidy layout, U8 author names wiring, and U9 tokens. (2026-12-28T14:08:00Z)
- Each helper writes its failing test and stops. The lead runs it alone and logs RED, then the helper writes the code and the lead logs GREEN. (2026-12-28T14:08:00Z)
- U10 is the docs, the ADR, and the records, which the lead writes after the helpers finish. (2026-12-28T14:08:00Z)
- Complete: P1 (2026-12-28T14:08:00Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-28T14:08:00Z` |
| End | `2026-12-28T15:01:34Z` |
| Wall clock | `53` |
| Wall clock (s) | `3214` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `6` |
| MCP calls | `0` |
| Parallel task batches | `2` |
| Notes | `none` |
- RED: U1 (code, 2026-12-28T14:10:02Z)
- U1 RED: agent-batch-v2.test.ts fails 19 of 26. The batch body takes no lanes, frames, connectors, or keys, and no pivotalLabel exists. Seven refusal cases pass. (2026-12-28T14:10:02Z)
- GREEN: U1 (code, 2026-12-28T14:14:01Z)
- U1 GREEN: agent-batch-v2.test.ts passes 26 of 26, board-model passes 391, and its types check. Two older batch tests follow ADR-0197: people stack above, and no keep step exists. (2026-12-28T14:14:01Z)
- Done: U1 (code, inline, none, 2026-12-28T14:14:01Z)
- RED: U2 (code, 2026-12-28T14:15:01Z)
- U2 RED: sticky-batches-v2-api.test.ts fails 3 of 4. The route answers no lanes, frames, or connectors and counts stickies alone. The pivotal label case passes, as U1 parses it. (2026-12-28T14:15:01Z)
- GREEN: U2 (code, 2026-12-28T14:15:33Z)
- U2 GREEN: the two batch route files pass 14 of 14, and sync-server types check. The route counts every object against the limit. The older layout case expects the hotspot below. (2026-12-28T14:15:33Z)
- Done: U2 (code, inline, none, 2026-12-28T14:15:33Z)
- RED: U5 (code, 2026-12-28T14:23:55Z)
- U5 RED: five new agent-mcp files fail 24 of 27, and team-token-required.test.ts fails 3 of 5. No lanes, keys, or connectors in add_stickies, no pivotal tools, no links in the summary. A helper wrote them. (2026-12-28T14:23:55Z)
- RED: U6 (code, 2026-12-28T14:24:08Z)
- U6 RED: agent-notice, agent-batches-history, and agent-badge tests fail 20 of 27. The review bar still shows, the outline still draws, and History lists no agent batches. A helper wrote them. (2026-12-28T14:24:08Z)
- RED: U7 (code, 2026-12-28T14:24:20Z)
- U7 RED: arrange.test.ts fails 17 of 17, arrange-api.test.ts 4 of 4, and tidy-up.test.tsx 3 of 4. No arrange function, route, or Tidy up button exists. A helper wrote them. (2026-12-28T14:24:20Z)
- RED: U9 (code, 2026-12-28T14:24:31Z)
- U9 RED: token-expiry.test.ts fails 26 of 31, token-expiry.test.tsx fails at import, and share-copy.test.tsx fails 4 of 4. No expiry choices, time left, or copy buttons exist. A helper wrote them. (2026-12-28T14:24:31Z)
- RED: U3 (code, 2026-12-28T14:27:04Z)
- U3 RED: author-names.test.tsx fails 5 of 6. Stickies draw a colour strip and no name, and no clipping helper exists. The case with no author passes. (2026-12-28T14:27:04Z)
- GREEN: U6 (code, 2026-12-28T14:27:34Z)
- U6 GREEN: the notice, batch history, badge, and history panel tests pass 49 of 49. The bar and outline are gone, and History undoes a whole batch in one step. (2026-12-28T14:27:34Z)
- Done: U6 (code, inline, none, 2026-12-28T14:27:34Z)
- GREEN: U3 (code, 2026-12-28T14:29:16Z)
- U3 GREEN: author-names.test.tsx passes 6 of 6 with three badge key suites, 23 in all. The name hides below the label scale with no redraw. The old strip case waits for U8. (2026-12-28T14:29:16Z)
- Done: U3 (code, inline, none, 2026-12-28T14:29:16Z)
- GREEN: U7 (code, 2026-12-28T14:36:59Z)
- U7 GREEN: arrange.test.ts passes 17 of 17, arrange-api.test.ts 4 of 4, and tidy-up.test.tsx 4 of 4. A second tidy writes nothing, and one undo step restores the old layout. (2026-12-28T14:36:59Z)
- Done: U7 (code, inline, none, 2026-12-28T14:36:59Z)
- GREEN: U5 (code, 2026-12-28T14:37:13Z)
- U5 GREEN: the five agent-mcp files pass 27 of 27, and team-token-required.test.ts 5 of 5. The bundle 7 path builds lanes, connectors, and pivotal phases with a board token and a web address. (2026-12-28T14:37:13Z)
- Done: U5 (code, inline, none, 2026-12-28T14:37:13Z)
- GREEN: U9 (code, 2026-12-28T14:37:24Z)
- U9 GREEN: token-expiry.test.ts passes 31 of 31, and the expiry and copy tests in canvas-web 25 of 25. The default is now 7 days, and 6 months is 4380 hours. (2026-12-28T14:37:24Z)
- Done: U9 (code, inline, none, 2026-12-28T14:37:24Z)
- RED: U4 (code, 2026-12-28T14:41:49Z)
- U4 RED: pivotal-lane.test.tsx fails 7 of 7, and two updated pivotal-events cases fail. The line is solid orange through the sticky, its name sits on the canvas, and no lane exists. (2026-12-28T14:41:49Z)
- RED: U8 (code, 2026-12-28T14:41:57Z)
- U8 RED: authors-pins.test.tsx fails 2 of 10, and agent-names.test.ts fails 4 of 4. The switch still reads Show author colours, the dots remain, and REST writes record no agent name. (2026-12-28T14:41:57Z)
- GREEN: U4 (code, 2026-12-28T14:45:28Z)
- U4 GREEN: pivotal-lane.test.tsx and pivotal-events.test.tsx pass 13 of 13. Two lane cases changed after RED: the board opens at a fit view, so they read the layer offset. (2026-12-28T14:45:28Z)
- Done: U4 (code, inline, none, 2026-12-28T14:45:28Z)
- GREEN: U8 (code, 2026-12-28T14:45:37Z)
- U8 GREEN: authors-pins.test.tsx passes 10 of 10, and agent-names.test.ts 4 of 4. REST writes record the agent token name, and the People list leaves agents out. (2026-12-28T14:45:37Z)
- Done: U8 (code, inline, none, 2026-12-28T14:45:37Z)
- RED: U10 (docs, 2026-12-28T14:59:24Z)
- U10 RED: docs-check finds 7 breaches in the two agent guides, and no ADR-0197 exists for the docs that cite it. (2026-12-28T14:59:24Z)
- GREEN: U10 (docs, 2026-12-28T15:01:24Z)
- U10 GREEN: ADR-0197 written, docs-check and prose-check pass, and the e2e repo guards pass 22 of 22. Both guide word limits rose for the new sections. (2026-12-28T15:01:24Z)
- Done: U10 (docs, inline, none, 2026-12-28T15:01:24Z)
- P2 used six helpers: MCP tools, agent batches, layout, author names, tokens, and records. The lead built U1 to U4 and U10. (2026-12-28T15:01:34Z)
- Complete: P2 (2026-12-28T15:01:34Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-28T15:01:34Z` |
| End | `2026-12-28T15:02:29Z` |
| Wall clock | `0` |
| Wall clock (s) | `55` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 408, agent-mcp 267, canvas-web 853, e2e vitest 173, sync-server 570 with 115 PostgreSQL and Keycloak cases skipped. (2026-12-28T15:01:34Z)
- P3 accepted: lint and types pass, docs-check and prose-check pass, and no suite holds stale UI text outside negative checks. (2026-12-28T15:02:29Z)
- Complete: P3 (2026-12-28T15:02:29Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-28T15:02:29Z` |
| End | `2026-12-28T15:34:10Z` |
| Wall clock | `31` |
| Wall clock (s) | `1901` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P4 (2026-12-28T15:02:29Z)
- CI fix: the lane label grew to a 28 px target for axe, and the copy spec reads the clipboard in Chromium only. (2026-12-28T15:10:45Z)
- CI fix 2: axe still flagged the lane label under the open side panel. The lane now hides a label that a panel or the screen edge covers. (2026-12-28T15:19:14Z)
- CI fix 3: the lane covered the sticky edit menu, so axe flagged a menu button. The lane now sits below the menu and every panel. (2026-12-28T15:26:29Z)

- P4 closed: 2026-12-28T15:34:10Z
- Records: bundle 6 finished the four backlog entries 0000187 to 0000190, so the records PR deletes them and rebuilds the index. (2026-12-28T15:34:51Z)

---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `88` |
| Total wall clock (s) | `5307` |
| Total agents spawned | `6` |
| Total MCP calls | `0` |
| Phases using parallelism | `1` |
| Primary tier agent calls | `6` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- CI duration: 19s (run 52325875877, 2026-12-28T15:34:34Z)
- Merged: PR #217 (2026-12-28T15:34:10Z)

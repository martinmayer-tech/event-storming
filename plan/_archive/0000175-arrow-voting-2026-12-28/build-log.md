---
title: "Build Log - 0000175-arrow-voting"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000175-arrow-voting

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000175-arrow-voting` |
| Pipeline start | `2026-12-28T04:50:27Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-28T04:50:27Z` |
| End | `2026-12-28T04:53:42Z` |
| Wall clock | `3` |
| Wall clock (s) | `195` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline on main at 4281d4d: board-model 311, canvas-web 647, agent-mcp 147, e2e vitest 169, and sync-server 468 with 100 skipped for PostgreSQL. (2026-12-28T04:53:31Z)
- Scope: GOAL19 items 5, 7, 9, and 10 as bundle 2. Arrow voting, facilitator controls, walk-through progress, and authors and pins, on one branch under the 0000175 run. (2026-12-28T04:53:31Z)
- Choice: a workshop root holds the facilitator state: step, timer, hotspot hold, narrator, vote state, and votes each. Only an owner may change it. (2026-12-28T04:53:31Z)
- Choice: a votes root holds one ballot per person, keyed by subject, as a list of sticky ids. A person changes only their own ballot, and an owner may clear any. (2026-12-28T04:53:31Z)
- Choice: ballots travel in the shared document, so votes stay hidden in the app, not secret. REST and MCP give results only after the reveal. (2026-12-28T04:53:31Z)
- Choice: the server tells each connection its own subject, name, and role, and writes each verified name to a people root no client may change. (2026-12-28T04:53:31Z)
- Choice: a sticky may hold an author subject, a validated tick, and a resolved tick. Export keeps the ticks and leaves the author out. (2026-12-28T04:53:31Z)
- Choice: the author colour comes from a hash of the subject, so the board stores no colour. A pins root holds each person's pinned sticky ids. (2026-12-28T04:53:37Z)
- Choice: follow-me relays the narrator's view as a stateless message. The server relays it only from the owner the workshop root names. (2026-12-28T04:53:37Z)
- Choice: the hotspot hold and the vote window guide the page only. A rule that races a facilitator click would refuse a well-behaved client in a loop. (2026-12-28T04:53:42Z)
- Choice: a top-bar strip shows the step dots and the timer to everyone, and a Workshop dock button opens the facilitator panel. ADR-0191 records it. (2026-12-28T04:53:42Z)
- Complete: P0 (2026-12-28T04:53:42Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-28T04:54:02Z` |
| End | `2026-12-28T04:54:02Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Eight requirements. U1 is the shared model, U2 the sync server, and U3 the MCP tools. (2026-12-28T04:54:02Z)
- U4 runs arrow voting, U5 the facilitator controls, U6 the walk-through progress, and U7 authors and pins. U8 is the browser spec and the records. (2026-12-28T04:54:02Z)
- Complete: P1 (2026-12-28T04:54:02Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-28T04:55:31Z` |
| End | `2026-12-28T05:27:30Z` |
| Wall clock | `31` |
| Wall clock (s) | `1919` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-28T04:55:31Z)
- U1 RED: workshop.test.ts fails all 25 tests. No workshop, vote, pin, or people call exists, and no sticky holds an author or a tick. (2026-12-28T04:55:32Z)
- GREEN: U1 (code, 2026-12-28T04:58:19Z)
- U1 GREEN: board-model passes 336 tests. The schema allows the four workshop roots, the author, and the two ticks, and export keeps the ticks only. (2026-12-28T04:58:19Z)
- Done: U1 (code, inline, none, 2026-12-28T04:58:19Z)
- Plan change: the coordinator asked for parallel helpers. U9 now lays the shared page hooks first, so each helper of U4 to U7 owns its own new files. (2026-12-28T05:00:22Z)
- RED: U9 (code, 2026-12-28T05:00:22Z)
- U9 RED: workshop-hooks.test.tsx fails to load. No workshop store, badge key, self message, Workshop panel, or strip exists. (2026-12-28T05:00:22Z)
- GREEN: U9 (code, 2026-12-28T05:05:23Z)
- U9 GREEN: canvas-web passes 655. The page reads the self message, the workshop store, and badge keys, and mounts stub sections for each helper. The dock test lists Workshop. (2026-12-28T05:05:23Z)
- Done: U9 (code, inline, none, 2026-12-28T05:05:23Z)
- RED: U4 (code, 2026-12-28T05:08:37Z)
- U4 RED: arrow-voting.test.tsx fails 7 of 9. The vote section, summary, and buttons render nothing, and the ranking keeps the given order. The helper wrote it. (2026-12-28T05:08:37Z)
- RED: U5 (code, 2026-12-28T05:08:38Z)
- U5 RED: facilitator-controls.test.tsx fails 9 of 10. The strip shows no dots, timer, or follow line, and the Facilitation section is missing. (2026-12-28T05:08:38Z)
- RED: U6 (code, 2026-12-28T05:08:39Z)
- U6 RED: walkthrough-progress.test.tsx fails 6 of 8. No Validated or Resolved toggle, open count, Progress section, or tick badge exists. (2026-12-28T05:08:39Z)
- RED: U7 (code, 2026-12-28T05:08:40Z)
- U7 RED: authors-pins.test.tsx fails 5 of 8. Every colour is one grey, and no strip, pin toggle, avatar, or People section exists. (2026-12-28T05:08:40Z)
- U4 test fix before RED: the PixiJS fake gains removeChildren, so a second badge draw on one sticky no longer throws. (2026-12-28T05:08:40Z)
- GREEN: U4 (code, 2026-12-28T05:11:31Z)
- U4 GREEN: arrow-voting.test.tsx passes 9 of 9. The helper narrowed the live-region query and the one-vote match after RED. (2026-12-28T05:11:31Z)
- GREEN: U5 (code, 2026-12-28T05:11:32Z)
- U5 GREEN: facilitator-controls.test.tsx passes 10 of 10. The strip shows step dots, the countdown, and the follow line. The helper fixed one live-region selector after RED. (2026-12-28T05:11:32Z)
- GREEN: U7 (code, 2026-12-28T05:11:50Z)
- U7 GREEN: authors-pins.test.tsx passes 8 of 8. Colours hash into ten dark tones, and pins draw as avatars. The helper changed the switch-off check to read the destroy call. (2026-12-28T05:11:50Z)
- GREEN: U6 (code, 2026-12-28T05:12:10Z)
- U6 GREEN: walkthrough-progress.test.tsx passes 8 of 8, and canvas-web passes 690. Two older pain point tests now read each item's own button, as the resolve status follows it. (2026-12-28T05:12:10Z)
- Done: U4 (code, inline, none, 2026-12-28T05:12:54Z)
- Done: U5 (code, inline, none, 2026-12-28T05:12:55Z)
- Done: U6 (code, inline, none, 2026-12-28T05:12:56Z)
- Done: U7 (code, inline, none, 2026-12-28T05:12:57Z)
- RED: U2 (code, 2026-12-28T05:13:04Z)
- U2 RED: workshop-api.test.ts fails all 7. No writer rule, self message, people write, follow relay, REST author, or workshop route exists. (2026-12-28T05:13:04Z)
- RED: U3 (code, 2026-12-28T05:14:34Z)
- U3 RED: workshop-tools.test.ts fails 5 of 5, and the tool count pins fail at 27. No get_workshop tool exists, and update_sticky drops the ticks. A helper wrote it. (2026-12-28T05:14:34Z)
- GREEN: U2 (code, 2026-12-28T05:20:43Z)
- U2 GREEN: sync-server passes 475 with 100 skipped. canvas-api.test.ts now expects the REST author and a second client id for the server's people entry. (2026-12-28T05:20:43Z)
- GREEN: U3 (code, 2026-12-28T05:20:51Z)
- U3 GREEN: agent-mcp passes 152. The docs check finds the workshop route in openapi.yaml, and four tests pin 28 tools. (2026-12-28T05:20:51Z)
- Done: U2 (code, inline, none, 2026-12-28T05:20:51Z)
- Done: U3 (code, inline, none, 2026-12-28T05:20:52Z)
- Icon fix: the icon set gains check, resolve, and pin outlines. The walk-through ticks and the pin toggle use them in place of plus, close, and pivot. (2026-12-28T05:21:26Z)
- U8 note: the new spec's first chromium run failed on axe target-size, nine nodes, because the step dots measured 10 px. I did not log RED at that moment, so this line records it late. (2026-12-28T05:25:49Z)
- U8 fix: each facilitator step dot is now a 24 px button with its dot drawn inside. book-notation.spec.ts now counts each item's own button. (2026-12-28T05:25:59Z)
- U8 passed with no timely RED marker, so this line replaces its GREEN marker (code, 2026-12-28T05:25:59Z)
- U8 GREEN: workshop-running.spec.ts and tutorial.spec.ts pass 8 of 8 in chromium on ports 1240 and 5180. The layout holds at 1600, 1280, 1024, and 900 px. (2026-12-28T05:25:59Z)
- U8 widths: the layout test now also walks 768 and 640 px, and it passes. U8 carries no GREEN or Done marker, because its RED came too late to log. (2026-12-28T05:27:25Z)
- Complete: P2 (2026-12-28T05:27:30Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-28T05:27:48Z` |
| End | `2026-12-28T05:38:26Z` |
| Wall clock | `10` |
| Wall clock (s) | `638` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3: every Vitest suite passes. board-model 336, canvas-web 690, agent-mcp 152, e2e 169, and sync-server 475 with 100 skipped. (2026-12-28T05:38:25Z)
- P3: lint and all five type checks exit 0. The e2e coverage guard failed once, until the records helper updated the counts. (2026-12-28T05:38:25Z)
- P3: agents.spec.ts failed 3 locally, because it calls port 1234 of another checkout's stack. CI judges it. (2026-12-28T05:38:25Z)
- Complete: P3 (2026-12-28T05:38:26Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-28T05:38:26Z` |
| End | `2026-12-28T06:07:00Z` |
| Wall clock | `28` |
| Wall clock (s) | `1714` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P4 (2026-12-28T05:38:30Z)
- P4: CI failed phases-notes.spec.ts in three browsers. It read the whole pain point item, which now holds the resolve status. It now reads each item's own button. (2026-12-28T05:54:48Z)

- P4 closed: 2026-12-28T06:07:00Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `76` |
| Total wall clock (s) | `4593` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `4` |
| Phases skipped | `none` |
- CI duration: 28s (run 52235224425, 2026-12-28T06:21:18Z)
- Merged: PR #206 (2026-12-28T06:07:00Z)

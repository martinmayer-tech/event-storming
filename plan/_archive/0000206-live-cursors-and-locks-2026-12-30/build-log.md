---
title: "Build Log - 0000206-live-cursors-and-locks"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000206-live-cursors-and-locks

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000206-live-cursors-and-locks` |
| Pipeline start | `2026-12-30T08:28:50Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-30T08:28:50Z` |
| End | `2026-12-30T08:32:41Z` |
| Wall clock | `3` |
| Wall clock (s) | `231` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: the human asked for live cursors, edit outlines, and sticky locks. Backlog entry 0000206 holds the request. (2026-12-30T08:32:40Z)
- Choice: awareness carries a cursor in board units and an editing field with sticky ids and a mode. The server stamps the verified name. (2026-12-30T08:32:40Z)
- Choice: one client pacer sends every awareness change, at most 36 in 10 s and one in 300 ms. The server cap rises to 40. (2026-12-30T08:32:40Z)
- Choice: each receiver eases a cursor from where it shows to the new point over 300 ms. Reduced motion places it at once. (2026-12-30T08:32:40Z)
- Choice: the app respects locks on live edits. The server refuses REST writes on a held sticky with 423 and the holder's name. (2026-12-30T08:32:41Z)
- Choice: the server refuses no live Yjs update for a lock, because a refused update stops the page until a reload. (2026-12-30T08:32:41Z)
- Choice: a lock ends with the edit, the link, or 12 s with no awareness update. The earliest server stamp wins a tie. (2026-12-30T08:32:41Z)
- Baseline: the clean clone test needs pnpm on PATH, which this machine lacks. The run uses each package's own suite instead. (2026-12-30T08:32:41Z)
- Complete: P0 (2026-12-30T08:32:41Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-30T08:32:41Z` |
| End | `2026-12-30T08:32:57Z` |
| Wall clock | `0` |
| Wall clock (s) | `16` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Five requirements live in plan/current/requirements. The lead builds every unit inline, test first, with no helper. (2026-12-30T08:32:53Z)
- U1 is the server hook and locks, and U2 the cursors. U3 is the outlines and locks in the app, U4 the agent refusal, and U5 the docs. (2026-12-30T08:32:57Z)
- Complete: P1 (2026-12-30T08:32:57Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-30T08:32:57Z` |
| End | `2026-12-30T09:05:09Z` |
| Wall clock | `32` |
| Wall clock (s) | `1932` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-30T08:34:03Z)
- GREEN: U1 (code, 2026-12-30T08:39:48Z)
- U1 GREEN: board-model passes 561 of 561, and the sync-server awareness files pass 14 of 14. Stamped states now carry the user. (2026-12-30T08:39:48Z)
- RED: U2 (code, 2026-12-30T08:39:48Z)
- GREEN: U2 (code, 2026-12-30T08:46:31Z)
- U2 GREEN: live-cursors.test.ts passes 11 of 11, and canvas-web passes 920 of 920. One pacer now sends the heartbeat. (2026-12-30T08:46:32Z)
- RED: U3 (code, 2026-12-30T08:46:32Z)
- GREEN: U3 (code, 2026-12-30T08:46:42Z)
- U3 GREEN: live-locks.test.tsx passes 6 of 6. The page announces the lock before a lost race, so the race text wins. (2026-12-30T08:46:42Z)
- RED: U4 (code, 2026-12-30T08:46:42Z)
- GREEN: U4 (code, 2026-12-30T08:47:50Z)
- U4 GREEN: agent-mcp passes 317 of 317. The tool error quotes the holder's name and marks it as untrusted data. (2026-12-30T08:47:50Z)
- RED: U5 (docs, 2026-12-30T08:48:29Z)
- Done: U1 (code, inline, none, 2026-12-30T08:58:59Z)
- Done: U2 (code, inline, none, 2026-12-30T08:58:59Z)
- Done: U3 (code, inline, none, 2026-12-30T08:58:59Z)
- Done: U4 (code, inline, none, 2026-12-30T08:58:59Z)
- Check: the full sync-server suite passes 609 with 115 skipped, after the edit-start push and the 423 route. (2026-12-30T08:59:00Z)
- The screenshots showed the outline tag under the edit menu. The tag now sits beside the top right corner. (2026-12-30T08:59:00Z)
- A pointer over a panel kept the last cursor alive. The page now sends null off the board and skips repeats. (2026-12-30T08:59:00Z)
- The lock words squeezed the row label into a narrow column. They now take a line of their own. (2026-12-30T08:59:00Z)
- Check: shared-changes.spec.ts failed, since a second tab of one person locked the first. Another tab of the same person now holds nothing. (2026-12-30T09:05:09Z)
- The e2e spec live-cursors.spec.ts passes 1 of 1 in Chromium. Screenshots show a cursor, an outline, a drag, and the list. (2026-12-30T09:05:09Z)
- Check: 57 of 80 Chromium specs pass on the temporary ports. The rest call port 1234, need fake media, or hit known local faults. (2026-12-30T09:05:09Z)
- Complete: P2 (2026-12-30T09:05:09Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-30T09:05:09Z` |
| End | `2026-12-30T09:05:15Z` |
| Wall clock | `0` |
| Wall clock (s) | `6` |
| Model tier | primary |
| Skills loaded | ravintio-verify |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- U5 RED: coverage-counts.test.ts listed 5 test files with no coverage row, and docs-check found 2 breaches. (2026-12-30T09:05:15Z)
- GREEN: U5 (docs, 2026-12-30T09:05:15Z)
- Done: U5 (docs, inline, none, 2026-12-30T09:05:15Z)
- U5 GREEN: coverage-counts.test.ts passes, docs-check and prose-check exit 0, and ADR-0209 states the lock trade-off. (2026-12-30T09:05:15Z)
- Self-review: the server stamps names and start times, the 423 names only the display name, and MCP marks it untrusted. (2026-12-30T09:05:15Z)
- Complete: P3 (2026-12-30T09:05:15Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-30T09:05:15Z` |
| End | `2026-12-30T09:22:20Z` |
| Wall clock | `17` |
| Wall clock (s) | `1025` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Human waiver: Batched markers, 2026-12-27, the standing human waiver covers this run. The lead marked the inline units after their checks ran. (2026-12-30T09:05:22Z)
- Self-correction: a pacer test read the cursor before its last send. The test now waits one send interval. (2026-12-30T09:05:22Z)
- Self-correction: the lock announcement replaced the lost-race message. The announce effect now runs before the yield effect. (2026-12-30T09:05:22Z)
- Self-correction: the roadmap change-log line held a time in the future. It now holds the real time. (2026-12-30T09:05:22Z)
- Self-correction: the outline tag sat under the edit menu. It now sits beside the top right corner. (2026-12-30T09:05:22Z)
- Self-correction: a pointer over a panel kept the last cursor alive. The page now sends null off the board. (2026-12-30T09:05:22Z)
- Self-correction: a second tab of one person locked the first. Another tab of the same person now holds nothing. (2026-12-30T09:05:22Z)
- Self-correction: build log lines ran past 25 words, and GREEN marks fell in the RED second. Shorter lines and reruns fixed both. (2026-12-30T09:05:22Z)
- Self-correction: offline.spec.ts failed in CI, since alice's open edit form locked bob out. Each page now closes its form, and the next retries. (2026-12-30T09:13:46Z)
- P4: offline.spec.ts failed on the first PR run in three browsers. The second run passed every check. (2026-12-30T09:32:17Z)
- P4: Production rehearsal failed on main after the squash, as a Docker image pull timed out. Only that job ran again. (2026-12-30T09:32:17Z)
- Complete: P4 (2026-12-30T09:32:33Z)

- P4 closed: 2026-12-30T09:22:20Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `53` |
| Total wall clock (s) | `3210` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `8` |
| Phases skipped | `none` |
- CI duration: 25s (run 52718995531, 2026-12-30T09:32:53Z)
- Merged: PR #242 (2026-12-30T09:22:20Z)

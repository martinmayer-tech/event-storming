---
title: "Build Log - 0000204-emoji-reactions"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000204-emoji-reactions

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000204-emoji-reactions` |
| Pipeline start | `2026-12-30T05:30:12Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-30T05:30:12Z` |
| End | `2026-12-30T05:31:13Z` |
| Wall clock | `1` |
| Wall clock (s) | `61` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: the human asked for emoji reactions on stickies, as in Miro. Backlog entry 0000204 holds the request. (2026-12-30T05:31:13Z)
- Choice: a reactions root keyed by subject, as votes and pins are. Each entry maps a sticky id to the reactions that person gave it. (2026-12-30T05:31:13Z)
- Choice: the root stores short reaction ids, not emoji, so a variation selector never splits one reaction in two. (2026-12-30T05:31:13Z)
- Choice: the sync server lets a person change only their own entry, and refuses any viewer. A REST write may not touch the root, so agents only read reactions. (2026-12-30T05:31:13Z)
- Choice: pills sit on the bottom line between the name and the pins, and turn with a diamond through the badgeLook geometry. Extra pills fold into a +N pill. (2026-12-30T05:31:13Z)
- Choice: the facilitator's hideReactions key hides every pill while a vote is open, in the app, in images, and in the API. (2026-12-30T05:31:13Z)
- Choice: the server PNG has no emoji font, so it draws seven small vector marks. The app, its export, and the server SVG write the emoji. (2026-12-30T05:31:13Z)
- Baseline: the clean clone test needs pnpm on PATH, which this machine lacks. The run uses each package's own suite instead. (2026-12-30T05:31:13Z)
- Complete: P0 (2026-12-30T05:31:13Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-30T05:31:13Z` |
| End | `2026-12-30T05:31:27Z` |
| Wall clock | `0` |
| Wall clock (s) | `14` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Six requirements live in plan/current/requirements. The lead builds every unit inline, test first, with no helper. (2026-12-30T05:31:27Z)
- U1 is the store and its checks, U2 the pills, and U3 the picker and access. (2026-12-30T05:31:27Z)
- U4 is images and agents, U5 the hide rule, and U6 the docs and records. (2026-12-30T05:31:27Z)
- Complete: P1 (2026-12-30T05:31:27Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-30T05:31:27Z` |
| End | `2026-12-30T05:58:02Z` |
| Wall clock | `26` |
| Wall clock (s) | `1595` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-30T05:33:27Z)
- RED: U2 (code, 2026-12-30T05:33:27Z)
- U1 and U2 RED: reactions.test.ts and reaction-pills.test.ts fail 20 of 23 before the store and the geometry exist. (2026-12-30T05:33:27Z)
- GREEN: U1 (code, 2026-12-30T05:36:06Z)
- U1 GREEN: board-model passes 511 of 511. The workshop state case now expects hideReactions false. (2026-12-30T05:36:06Z)
- The image cases in reaction-pills.test.ts pass too, so the board image part of U4 lands with the geometry. (2026-12-30T05:36:06Z)
- RED: U4 (code, 2026-12-30T05:37:02Z)
- RED: U5 (code, 2026-12-30T05:37:02Z)
- U4 and U5 RED: reactions-api.test.ts in sync-server fails 7 of 10 before the server rules and routes read the reactions. (2026-12-30T05:37:02Z)
- RED: U3 (code, 2026-12-30T05:41:14Z)
- U2, U3, and U5 RED in canvas-web: reactions.test.tsx fails 10 of 11 before the scene, the picker, and the hide toggle exist. (2026-12-30T05:41:14Z)
- GREEN: U2 (code, 2026-12-30T05:45:06Z)
- GREEN: U3 (code, 2026-12-30T05:45:06Z)
- GREEN: U4 (code, 2026-12-30T05:45:06Z)
- GREEN: U5 (code, 2026-12-30T05:45:06Z)
- U2 to U5 GREEN: board-model 511, agent-mcp 303, and canvas-web 888 pass. The sync-server reaction cases pass 10 of 10. (2026-12-30T05:45:06Z)
- Two older cases now expect the reactions part and the reactionsHidden field. eslint and tsc pass. (2026-12-30T05:45:06Z)
- Done: U1 (code, inline, none, 2026-12-30T05:51:31Z)
- Done: U2 (code, inline, none, 2026-12-30T05:51:31Z)
- Done: U3 (code, inline, none, 2026-12-30T05:51:31Z)
- Done: U4 (code, inline, none, 2026-12-30T05:51:31Z)
- Done: U5 (code, inline, none, 2026-12-30T05:51:31Z)
- Self-review: the pill emoji overlapped its count in the first screenshot. The emoji box grew to 13 pixels, and PILL_COUNT_X now holds the offset for the scene and the image. (2026-12-30T05:51:31Z)
- emoji-reactions.spec.ts passes in Chromium on ports 1240 and 5180, with the icon, workshop, edit, export, smooth board, and axe specs. (2026-12-30T05:51:31Z)
- RED: U6 (docs, 2026-12-30T05:51:39Z)
- GREEN: U6 (docs, 2026-12-30T05:57:39Z)
- Done: U6 (docs, inline, none, 2026-12-30T05:57:39Z)
- P2 used no helper. eslint passes, and tsc passes in five packages. (2026-12-30T05:58:02Z)
- Complete: P2 (2026-12-30T05:58:02Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-30T05:58:03Z` |
| End | `2026-12-30T05:59:03Z` |
| Wall clock | `1` |
| Wall clock (s) | `60` |
| Model tier | primary |
| Skills loaded | ravintio-validate |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 511, agent-mcp 303, canvas-web 888, e2e vitest 173, sync-server 598 with 115 skipped. eslint and tsc pass. (2026-12-30T05:58:03Z)
- Self-correction: a P1 log line ran past 25 words, and the script refused it. Shorter lines replaced it. (2026-12-30T05:58:03Z)
- Self-correction: the screenshot spec ticked a second row in the Stickies list, which selects both. It now clears each ticked row first. (2026-12-30T05:58:03Z)
- Self-correction: the pill emoji overlapped its count. The emoji box grew to 13 pixels, and both renderers share PILL_COUNT_X. (2026-12-30T05:58:03Z)
- Note: the U4 image cases passed before their RED marker, since U2 had already drawn the pills in the shared renderer. (2026-12-30T05:58:03Z)
- P3 accepted: docs-check and prose-check pass. The screenshots show the pills on a normal sticky and on a diamond, in the app and in images. (2026-12-30T05:59:03Z)
- Complete: P3 (2026-12-30T05:59:03Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-30T05:59:03Z` |
| End | `2026-12-30T06:20:12Z` |
| Wall clock | `21` |
| Wall clock (s) | `1269` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P4: every PR check passed. One WebKit shard stalled in its browser install, so the lead cancelled and reran that run. (2026-12-30T06:23:34Z)
- Note: one test run showed the U2 to U5 GREEN results at once, so their markers share a second. (2026-12-30T06:23:34Z)
- Complete: P4 (2026-12-30T06:23:34Z)

- P4 closed: 2026-12-30T06:20:12Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `50` |
| Total wall clock (s) | `3000` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `3` |
| Phases skipped | `none` |
- Human waiver: Batched markers, 2026-12-30, one test run showed the U2, U3, U4, and U5 GREEN results, under the human's standing waiver of 2026-12-27
- CI duration: 34s (run 52690991023, 2026-12-30T06:27:24Z)
- Merged: PR #236 (2026-12-30T06:20:12Z)

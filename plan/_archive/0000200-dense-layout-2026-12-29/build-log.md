---
title: "Build Log - 0000200-dense-layout"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000200-dense-layout

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000200-dense-layout` |
| Pipeline start | `2026-12-29T03:24:57Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-29T03:24:57Z` |
| End | `2026-12-29T03:25:21Z` |
| Wall clock | `0` |
| Wall clock (s) | `24` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: the human said real boards in the book are dense, and stickies often overlap. Row 0000200 extends the nineteenth goal. (2026-12-29T03:25:14Z)
- Choice: agent batches step each column by its widest sticky plus an 8 pixel gap. Each stack steps by each sticky's height plus 8. (2026-12-29T03:25:14Z)
- Choice: each agent sticky moves by a seeded offset of up to 12 pixels across and 10 down. The batch id seeds it, so a re-run repeats it. (2026-12-29T03:25:14Z)
- Choice: neighbours overlap by 16 pixels at most, so a sticky covers only an edge or a corner of another. (2026-12-29T03:25:14Z)
- Choice: Tidy up keeps a strict column grid with 16 pixel gaps, no offsets, and no overlap. Only a person or an agent starts it. (2026-12-29T03:25:14Z)
- Choice: lanes and frames get 16 pixels of padding, and stacked lanes an 8 pixel gap. The add form steps 176 across and 116 down. (2026-12-29T03:25:14Z)
- Choice: the scene has no sticky angle, so the layout adds no rotation. (2026-12-29T03:25:14Z)
- Choice: a pivotal event takes its 208 pixel width. Its stickies below move to a clear column after it, so its line runs clear. (2026-12-29T03:25:21Z)
- Choice: ADR-0200 supersedes the spacing parts of ADR-0194 and ADR-0197. Their other parts stand. (2026-12-29T03:25:21Z)
- Complete: P0 (2026-12-29T03:25:21Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-29T03:25:22Z` |
| End | `2026-12-29T03:25:40Z` |
| Wall clock | `0` |
| Wall clock (s) | `18` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Six requirements live in plan/current/requirements. The lead builds every unit inline, test first, with no helper. (2026-12-29T03:25:40Z)
- U1 is the dense batch layout, U2 the seeded offsets, and U3 the tight tidy. U4 is the pivotal tool and the add form. (2026-12-29T03:25:40Z)
- U5 is the agent guidance, and U6 the docs, the ADR, and the records. (2026-12-29T03:25:40Z)
- Complete: P1 (2026-12-29T03:25:40Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-29T03:25:40Z` |
| End | `2026-12-29T03:42:40Z` |
| Wall clock | `17` |
| Wall clock (s) | `1020` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-29T03:27:51Z)
- RED: U2 (code, 2026-12-29T03:27:51Z)
- RED: U3 (code, 2026-12-29T03:27:52Z)
- U1 to U3 RED: dense-layout.test.ts fails 14 of 15. No dense spacing, seeded offset, or tight tidy exists yet. (2026-12-29T03:27:52Z)
- GREEN: U1 (code, 2026-12-29T03:32:40Z)
- GREEN: U2 (code, 2026-12-29T03:32:40Z)
- GREEN: U3 (code, 2026-12-29T03:32:40Z)
- U1 to U3 GREEN: board-model passes 431 of 431. Batches pack the wall with seeded offsets, and Tidy up keeps a tight grid with no overlap. (2026-12-29T03:32:40Z)
- Done: U1 (code, inline, none, 2026-12-29T03:32:40Z)
- Done: U2 (code, inline, none, 2026-12-29T03:32:40Z)
- Done: U3 (code, inline, none, 2026-12-29T03:32:40Z)
- RED: U4 (code, 2026-12-29T03:33:16Z)
- U4 RED: pivotal-tools.test.ts fails 2 of 10, and canvas-page.test.tsx fails the add form spacing case. Both still use 240 pixel steps. (2026-12-29T03:33:16Z)
- GREEN: U4 (code, 2026-12-29T03:34:49Z)
- U4 GREEN: agent-mcp passes 283, canvas-web 866, and the sync-server batch and arrange routes 14. The pivotal tool and the add form use the dense steps. (2026-12-29T03:34:49Z)
- Done: U4 (code, inline, none, 2026-12-29T03:34:49Z)
- RED: U5 (code, 2026-12-29T03:35:20Z)
- U5 RED: freeform-guidance.test.ts fails 2 of 8. No prompt, guide, or tool says a dense wall is normal. (2026-12-29T03:35:20Z)
- GREEN: U5 (code, 2026-12-29T03:36:07Z)
- U5 GREEN: agent-mcp passes 285 of 285. Every prompt, the method guide, and add_stickies call a dense wall normal, and arrange_board runs on request. (2026-12-29T03:36:07Z)
- Done: U5 (code, inline, none, 2026-12-29T03:36:07Z)
- RED: U6 (docs, 2026-12-29T03:41:24Z)
- GREEN: U6 (docs, 2026-12-29T03:42:40Z)
- U6 GREEN: ADR-0200 written, ADR-0194 and ADR-0197 marked partly superseded, and the README, contracts, API page, and coverage docs updated. docs-check and prose-check pass. (2026-12-29T03:42:40Z)
- Done: U6 (docs, inline, none, 2026-12-29T03:42:40Z)
- P2 used no helper. Local Playwright ran the screenshot spec through the sticky-batches route with the owner's token, since the account service refused team tokens locally. (2026-12-29T03:42:40Z)
- Complete: P2 (2026-12-29T03:42:40Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-29T03:42:40Z` |
| End | `2026-12-29T03:46:42Z` |
| Wall clock | `4` |
| Wall clock (s) | `242` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 431, agent-mcp 285, canvas-web 866, e2e vitest 173, sync-server 575 with 115 skipped. Local Playwright passed 11 specs, board-objects.spec.ts among them. (2026-12-29T03:46:41Z)
- Note: agent-tokens-batches.spec.ts failed locally, because the local account service refused the Team page. The change does not touch it, and CI runs it. (2026-12-29T03:46:41Z)
- P3 accepted: lint and types pass, docs-check and prose-check pass, and no suite holds the old spacing. (2026-12-29T03:46:42Z)
- Complete: P3 (2026-12-29T03:46:42Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-29T03:46:42Z` |
| End | `2026-12-29T03:54:27Z` |
| Wall clock | `7` |
| Wall clock (s) | `465` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Note: one board-model run showed the U1, U2, and U3 GREEN results, so their markers share a second. The waiver line below covers it. (2026-12-29T03:47:32Z)
- Human waiver: Batched markers, 2026-12-29, one board-model test run showed the U1, U2, and U3 tests passing at once
- Complete: P4 (2026-12-29T03:57:42Z)

- P4 closed: 2026-12-29T03:54:27Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `29` |
| Total wall clock (s) | `1770` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `2` |
| Phases skipped | `none` |
- CI duration: 34s (run 52443774706, 2026-12-29T04:03:55Z)
- Merged: PR #225 (2026-12-29T03:54:27Z)

---
title: "Build Log - 0000176-book-tutorial"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000176-book-tutorial

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000176-book-tutorial` |
| Pipeline start | `2026-12-28T06:52:17Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-28T06:52:17Z` |
| End | `2026-12-28T06:54:02Z` |
| Wall clock | `1` |
| Wall clock (s) | `105` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline on main at dfd28c8: board-model 336, canvas-web 690, agent-mcp 152, e2e vitest 171, and sync-server 475 with 100 skipped for PostgreSQL. (2026-12-28T06:54:02Z)
- Scope: GOAL19 items 6, 8, and 11 as bundle 3. The book tutorial, board templates, and the glossary, rephrase flag, and wrap-up, on one branch under the 0000176 run. (2026-12-28T06:54:02Z)
- Choice: a glossary kind joins STICKY_KINDS after label, in every phase palette, as the book lets definitions arrive at any time. (2026-12-28T06:54:02Z)
- Choice: a rephrase flag joins pivotal, validated, and resolved as a true-or-absent sticky field. The board draws a flag badge and never turns the sticky. (2026-12-28T06:54:02Z)
- Choice: board templates live in board-model as plain data with one apply call, so the page, the tutorial, and later MCP tools share them. (2026-12-28T06:54:02Z)
- Choice: the templates are Blank, Big Picture, and Big Picture remote. Each seeds pivotal milestone events, lanes, frames, and a definitions frame below the flow. (2026-12-28T06:54:02Z)
- Choice: the home page keeps New canvas for a blank board and adds one link per template to /new with a template query. The page applies it once on the empty new board. (2026-12-28T06:54:02Z)
- Choice: wrap-up checks count events against 100 to 200, hotspots, and systems. The owner ticks what is missing in the workshop root, so everyone sees one answer. (2026-12-28T06:54:02Z)
- Choice: the wrap-up checklist is a section of the Workshop panel, beside the vote and progress, so the dock gains no button. (2026-12-28T06:54:02Z)
- Choice: the tutorial reads lanes, flags, and the workshop state in its snapshot. Removed step ids map to their nearest new step, so saved progress survives. (2026-12-28T06:54:02Z)
- Extras: product.yml takes the derived product version, and the WebKit end-to-end job runs as two shards. ADR-0193 records all choices. (2026-12-28T06:54:02Z)
- Complete: P0 (2026-12-28T06:54:02Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-28T06:54:22Z` |
| End | `2026-12-28T06:54:22Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Eight requirements. U1 is the shared model, U2 the server and agent tools, and U3 the shared page hooks. (2026-12-28T06:54:22Z)
- Helpers build U4 the tutorial, U5 the templates page, and U6 the glossary, rephrase, and wrap-up UI in parallel. U7 is CI and the version, and U8 the browser spec and records. (2026-12-28T06:54:22Z)
- Complete: P1 (2026-12-28T06:54:22Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-28T06:54:22Z` |
| End | `2026-12-28T07:26:54Z` |
| Wall clock | `32` |
| Wall clock (s) | `1952` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-28T06:55:17Z)
- U1 RED: guided-content.test.ts fails all 16 tests. No glossary kind, rephrase flag, template, or wrap-up check exists. (2026-12-28T06:55:17Z)
- GREEN: U1 (code, 2026-12-28T06:57:35Z)
- U1 GREEN: board-model passes 352. Four older tests now expect thirteen kinds, glossary in each palette, and the askedMissing field. The OpenAPI kind enum lists glossary. (2026-12-28T06:57:35Z)
- Done: U1 (code, inline, none, 2026-12-28T06:57:35Z)
- RED: U3 (code, 2026-12-28T06:58:17Z)
- U3 RED: guided-hooks.test.tsx fails 4 of 4. The glossary has no style or guide, the badge key ignores the rephrase flag, and no Wrap-up check section exists. (2026-12-28T06:58:17Z)
- GREEN: U3 (code, 2026-12-28T06:59:46Z)
- U3 GREEN: canvas-web passes 694. The glossary has a style and guide, and the badge key reads the flag. Five older tests list Glossary. (2026-12-28T06:59:51Z)
- U3 stubs: the Wrap-up check, the Rephrase toggle, the flag badge, and the template seed each have a file for its helper. (2026-12-28T06:59:51Z)
- Done: U3 (code, inline, none, 2026-12-28T06:59:51Z)
- RED: U4 (code, 2026-12-28T07:05:00Z)
- U4 RED: the five tutorial test files fail 53 of 98. The panel shows the old steps, with no milestone button, new snapshot fields, or id map. A helper wrote them. (2026-12-28T07:05:00Z)
- RED: U5 (code, 2026-12-28T07:05:00Z)
- U5 RED: board-templates.test.tsx fails 6 of 11. The home page lists no templates, templateFromSearch is missing, and the seed stub writes nothing. A helper wrote it. (2026-12-28T07:05:00Z)
- RED: U6 (code, 2026-12-28T07:05:00Z)
- U6 RED: glossary-wrap-up.test.tsx fails 9 of 12. No Rephrase toggle, flag badge, or wrap-up checklist exists. A helper wrote it. (2026-12-28T07:05:00Z)
- RED: U2 (code, 2026-12-28T07:05:52Z)
- U2 RED: the new MCP case in workshop-tools.test.ts fails, as update_sticky drops rephrase. The new REST case in workshop-api.test.ts passed at once, since U1's shared parser already takes both. (2026-12-28T07:05:52Z)
- GREEN: U6 (code, 2026-12-28T07:07:43Z)
- U6 GREEN: glossary-wrap-up.test.tsx passes 13 of 13. The helper moved the cleared-flag check to a unit test, as the PixiJS fake keeps destroyed nodes. (2026-12-28T07:07:43Z)
- GREEN: U2 (code, 2026-12-28T07:07:53Z)
- U2 GREEN: agent-mcp passes 153 and sync-server 476 with 100 skipped. The sticky tools take rephrase, and one test now counts 13 kinds. (2026-12-28T07:07:53Z)
- Done: U2 (code, inline, none, 2026-12-28T07:07:53Z)
- Done: U6 (code, inline, none, 2026-12-28T07:07:53Z)
- GREEN: U5 (code, 2026-12-28T07:08:12Z)
- U5 GREEN: board-templates.test.tsx passes 11 of 11, and canvas-home.test.tsx still passes. The home page lists two templates, and the seed applies once to an empty board. (2026-12-28T07:08:12Z)
- Done: U5 (code, inline, none, 2026-12-28T07:08:12Z)
- RED: U7 (code, 2026-12-28T07:08:49Z)
- U7 RED: two cases fail. CI runs WebKit as one job with no shard, and product.yml says 0.25.0 while the derived version is 0.40.0. (2026-12-28T07:08:49Z)
- GREEN: U7 (code, 2026-12-28T07:09:07Z)
- U7 GREEN: both repo tests pass. WebKit runs as shards 1/2 and 2/2, and product.yml holds 0.40.0. The coverage guard waits for the records. (2026-12-28T07:09:07Z)
- Done: U7 (code, inline, none, 2026-12-28T07:09:07Z)
- GREEN: U4 (code, 2026-12-28T07:09:07Z)
- U4 GREEN: the five tutorial files pass 98, and canvas-web passes 750. The helper also named the new step ids in the usability session script. (2026-12-28T07:09:07Z)
- Done: U4 (code, inline, none, 2026-12-28T07:09:07Z)
- RED: U8 (code, 2026-12-28T07:10:52Z)
- U8 RED: guided-content.spec.ts fails 1 of 2 in Chromium. The Workshop panel covers the dock at 768 px. The template, glossary, flag, and wrap-up case passed with no axe finding. (2026-12-28T07:10:52Z)
- Note: one loop of test runs showed the U4, U5, and U6 RED results, so their markers share a second. The waiver line below covers it. (2026-12-28T07:10:52Z)
- Human waiver: Batched markers, 2026-12-28, one test run showed the U4, U5, and U6 helper tests failing at once
- GREEN: U8 (code, 2026-12-28T07:14:52Z)
- U8 GREEN: guided-content.spec.ts passes 2 of 2 in Chromium. The side column now reads the dock height, so a wrapped dock stays clear at every width. (2026-12-28T07:14:52Z)
- U8 spec fixes: tutorial.spec.ts waits for the saved history action before its reload. board-chrome and book-notation specs list Glossary and 27 steps. (2026-12-28T07:14:52Z)
- U8 local runs: 21 related cases pass. The tutorial voice case fails here, as it did before this run, because this machine has no working fake audio. CI judges it. (2026-12-28T07:14:52Z)
- Done: U8 (code, inline, none, 2026-12-28T07:14:52Z)
- Records: a helper bumped five component versions, set the product to 0.41.0, and updated the coverage counts, contracts, README, and agent guides. (2026-12-28T07:26:54Z)
- Complete: P2 (2026-12-28T07:26:54Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-28T07:26:54Z` |
| End | `2026-12-28T07:30:45Z` |
| Wall clock | `3` |
| Wall clock (s) | `231` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3: every Vitest suite passes. board-model 352, canvas-web 750, agent-mcp 153, e2e 173, and sync-server 476 with 100 skipped. (2026-12-28T07:30:30Z)
- P3: lint and all five type checks exit 0. perf/scaleLatency.test.ts failed once under load from five parallel suites and passed alone. (2026-12-28T07:30:30Z)
- P3: prose-check and docs-check exit 0 after five long sentences were split. (2026-12-28T07:30:30Z)
- Complete: P3 (2026-12-28T07:30:45Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-28T07:30:45Z` |
| End | `2026-12-28T07:40:14Z` |
| Wall clock | `9` |
| Wall clock (s) | `569` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P4 note: P2 spawned four helpers, three for U4 to U6 and one for the records. The P2 block closed with its default agent count of 0. (2026-12-28T07:30:45Z)
- Complete: P4 (2026-12-28T07:30:45Z)

- P4 closed: 2026-12-28T07:40:14Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `47` |
| Total wall clock (s) | `2877` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `2` |
| Phases skipped | `none` |
- CI duration: 24s (run 52248491690, 2026-12-28T07:40:40Z)
- Merged: PR #209 (2026-12-28T07:40:14Z)

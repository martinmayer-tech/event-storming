---
title: "Build Log - 0000192-mcp-bundle-7-gaps"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000192-mcp-bundle-7-gaps

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000192-mcp-bundle-7-gaps` |
| Pipeline start | `2026-12-30T01:07:45Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-30T01:07:45Z` |
| End | `2026-12-30T01:07:55Z` |
| Wall clock | `0` |
| Wall clock (s) | `10` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: row 0000192 opens the twentieth goal. It checks the four bundle 7 MCP gaps again on the code after ADR-0199 and ADR-0200, and fixes the ones that still reproduce. (2026-12-30T01:07:55Z)
- Check: gap 1 reproduces. A batch sticky with an event index stores no link. The summary finds a hotspot's event by x and names no event for an opportunity. (2026-12-30T01:07:55Z)
- Check: gap 2 reproduces. A glossary sticky with no lane lands in the main loose row above the first lane, at y 425 over a lane at 560. (2026-12-30T01:07:55Z)
- Check: gap 3 reproduces. add_pivotal_event steps from the after event with no look at other lanes. Its dashed line can cut through another lane's event. (2026-12-30T01:07:55Z)
- Check: gap 4 reproduces. arrange_board writes one transaction but no batch, so the History panel offers no undo for an agent's tidy. (2026-12-30T01:07:55Z)
- Check: the tool descriptions no longer name a Pivotal events lane. docs/agent-mcp.md and docs/agent-api.md still describe the lane and a dotted line. (2026-12-30T01:07:55Z)
- Choice: a batch stores the link as an event field holding the event's id. Readers trust it only while the sticky stays in its event's column. (2026-12-30T01:07:55Z)
- Choice: glossary stickies with no lane and no event run in a row below every lane and sticky, in a batch and in Tidy up. (2026-12-30T01:07:55Z)
- Choice: a new route adds a pivotal event in a free column. When later stickies block it, they move right in the same write, and the move joins the batch. (2026-12-30T01:07:55Z)
- Choice: a moves root records the places a batch changed. Undo from the History panel restores them, so a tidy undoes as one step. (2026-12-30T01:07:55Z)
- Complete: P0 (2026-12-30T01:07:55Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-30T01:07:55Z` |
| End | `2026-12-30T01:08:27Z` |
| Wall clock | `0` |
| Wall clock (s) | `32` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Six requirements live in plan/current/requirements. The lead builds every unit inline, test first, with no helper. (2026-12-30T01:08:27Z)
- U1 is the event link, U2 the glossary row, U3 the pivotal route, and U4 the tidy batch with its moves record. (2026-12-30T01:08:27Z)
- U5 fixes the stale descriptions and docs, and U6 writes the ADR and the records. (2026-12-30T01:08:27Z)
- Complete: P1 (2026-12-30T01:08:27Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-30T01:08:27Z` |
| End | `2026-12-30T01:31:55Z` |
| Wall clock | `23` |
| Wall clock (s) | `1408` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-30T01:09:08Z)
- U1 RED: mcp-gaps.test.ts fails 5 of 5. No sticky stores its event link, and no reader checks one. (2026-12-30T01:09:08Z)
- GREEN: U1 (code, 2026-12-30T01:10:31Z)
- U1 GREEN: board-model mcp-gaps.test.ts passes 5 of 5, and agent-mcp passes 289. Batch stickies keep their event link, and the summary and Tidy up read it. (2026-12-30T01:10:31Z)
- Done: U1 (code, inline, none, 2026-12-30T01:10:31Z)
- RED: U2 (code, 2026-12-30T01:11:15Z)
- U2 RED: mcp-gaps.test.ts fails 5 of 10. A glossary lands above the first lane, and Tidy up joins it to a near event. (2026-12-30T01:11:15Z)
- GREEN: U2 (code, 2026-12-30T01:12:40Z)
- U2 GREEN: board-model passes 441 of 441. A batch term lands below every lane, and Tidy up keeps terms in a row below the lowest lane. (2026-12-30T01:12:40Z)
- Done: U2 (code, inline, none, 2026-12-30T01:12:40Z)
- RED: U4 (code, 2026-12-30T01:14:11Z)
- U4 RED: mcp-gaps.test.ts fails 6 of 16. A tidy records no moves, so no batch row or undo exists for it. (2026-12-30T01:14:11Z)
- GREEN: U4 (code, 2026-12-30T01:18:30Z)
- U4 GREEN: board-model passes 447, sync-server batch-moves and arrange 7, canvas-web 867, and agent-mcp 289. A tidy records its moves as one batch, and Undo puts them back. (2026-12-30T01:18:30Z)
- Done: U4 (code, inline, none, 2026-12-30T01:18:30Z)
- RED: U3 (code, 2026-12-30T01:19:26Z)
- U3 RED: mcp-gaps.test.ts fails 7 of 23. No board-model step places a pivotal event in a free column across lanes. (2026-12-30T01:19:26Z)
- GREEN: U3 (code, 2026-12-30T01:24:20Z)
- U3 GREEN: board-model passes 454, sync-server 579, and agent-mcp 290. A pivotal event takes a free column across lanes, and its moves undo with it. (2026-12-30T01:24:20Z)
- Done: U3 (code, inline, none, 2026-12-30T01:24:20Z)
- RED: U5 (code, 2026-12-30T01:25:21Z)
- U5 RED: stale-lane-text.test.ts fails 1 of 3 on the docs before the U3 edit. agent-api.md still names a dotted line. The tool descriptions already pass. (2026-12-30T01:25:21Z)
- U5 GREEN: stale-lane-text.test.ts passes 3 of 3. No tool or doc names the lane, the strip, or a dotted line, and the deprecated fields stay. (2026-12-30T01:25:21Z)
- GREEN: U5 (code, 2026-12-30T01:25:27Z)
- Done: U5 (code, inline, none, 2026-12-30T01:25:27Z)
- RED: U6 (docs, 2026-12-30T01:31:54Z)
- GREEN: U6 (docs, 2026-12-30T01:31:55Z)
- U6 GREEN: ADR-0202 and the docs, contracts, M-016, and coverage pages match the change. The backlog entry closed, and docs-check and prose-check pass. (2026-12-30T01:31:55Z)
- Done: U6 (docs, inline, none, 2026-12-30T01:31:55Z)
- P2 used no helper. eslint passes, and tsc passes in five packages. (2026-12-30T01:31:55Z)
- Complete: P2 (2026-12-30T01:31:55Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-30T01:32:05Z` |
| End | `2026-12-30T01:32:31Z` |
| Wall clock | `0` |
| Wall clock (s) | `26` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 454, agent-mcp 293, canvas-web 867, e2e vitest 173, sync-server 579 with 115 skipped. eslint and tsc pass. (2026-12-30T01:32:31Z)
- Note: no local Playwright run. The only visible change is the row text of an agent's tidy, which a canvas-web test covers. CI runs every browser. (2026-12-30T01:32:31Z)
- P3 accepted: docs-check and prose-check pass, and all four gaps reproduced before their fixes. (2026-12-30T01:32:31Z)
- Complete: P3 (2026-12-30T01:32:31Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-30T01:32:44Z` |
| End | `2026-12-30T01:55:13Z` |
| Wall clock | `22` |
| Wall clock (s) | `1349` |
| Model tier | primary |
| Skills loaded | ravintio-orchestrator,ravintio-north-star |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P4 (2026-12-30T01:58:40Z)

- P4 closed: 2026-12-30T01:55:13Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `47` |
| Total wall clock (s) | `2848` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `3` |
| Phases skipped | `none` |
- CI duration: 38s (run 52655481671, 2026-12-30T02:01:21Z)
- Merged: PR #227 (2026-12-30T01:55:13Z)

---
title: "Discovery - 0000024-proximity-text-chat"
summary: "Raw findings before the self-check for proximity text chat."
---
# Discovery - 0000024-proximity-text-chat

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000023 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `70ea4c4` after PR #22 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.14.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`, so the budget is 14 points.
- The roadmap row asks for text chat between collaborators near each other on the canvas. Agents reach chat through the API.
- The canvas has no chat. No component stores a canvas position for an actor.
- The presence registry (`src/sync-server/src/presence.ts`) keeps actors in memory with kind, id, and a verified name. It holds no position (ADR-0023).
- The server pushes presence and history to browsers as stateless messages (`src/sync-server/src/index.ts:232`). The browser parses them in `parseStatelessMessage` (`src/canvas-web/src/session.ts:95`).
- The REST routes live in `src/sync-server/src/canvasApi.ts`, with `src/sync-server/docs/openapi.yaml` as the contract. A write route refuses the viewer role with 403 `read-only`.
- `StickyScene` owns the view, a `Viewport` of pan and scale (`src/canvas-web/src/viewport.ts`). `SceneNavigation` gives the page pan and zoom controls, but not the view centre.
- Agent tokens carry the editor or viewer role on one canvas (ADR-0019). The MCP server wraps the REST routes (ADR-0022).
- No route limits a caller's request rate.
- Constraining ADRs: ADR-0019, ADR-0021, ADR-0022, and ADR-0023.
- Backlog: pull in 0000024, the source of this row. Leave 0000025 open, because it serves row 22.
- Repo instructions: none.

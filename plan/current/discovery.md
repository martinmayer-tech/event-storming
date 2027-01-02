---
title: "Discovery - 0000233-board-items-model"
summary: "Raw discovery-pass findings for bundle 2 of the twenty-second goal: the item model, shapes, drawing, free text, and plain stickies."
---
# Discovery - 0000233-board-items-model

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000233-board-items-model, cut from origin/main at 2762735e, with the bundle 1 records commit b34a548f` |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.65.0`. Next minor `0.66.0`. The live server runs 0.64.0.
- Last archive: `plan/_archive/0000231-touch-cursor-centre-2027-01-02`. Backlog: none open.
- Repo instructions (`ravintio-overrides/instructions/`): none.
- Bundle rows: 0000233 (item model), 0000234 (shape library), 0000235 (pen, highlighter, eraser), 0000236 (free text and plain stickies). ADR-0237 sets the split.
- The board holds stickies (`stickies` root) and the board objects of ADR-0190: `lanes`, `frames`, and `connectors`, each a Yjs map keyed by UUID. `src/board-model/src/boardObjects.ts` writes them.
- The sync server refuses any root outside an allowlist (`checkRoots` in `schema.ts`). Its update check in `src/sync-server/src/updateCheck.ts` checks each changed object entry and each root cap.
- A `label` sticky kind already draws free bold text with no card (ADR-0190).
- The canvas file stays at version 2 with optional lists (`canvasJson.ts`). Snapshots copy every list (`snapshots.ts`). The board image SVG comes from `board-model/image` (ADR-0203).
- The page undo is one `Y.UndoManager` over the stickies and object roots (`canvas-web/src/deleteUndo.ts`).
- The scene is PixiJS 8 (`StickyScene.tsx`, `boardLayers.ts`). It draws only what shows and what changed (ADR-0186). Two fingers pan and zoom (ADR-0236).
- The live lock rule in `liveAwareness.ts` reads any id of at most 200 characters, so an item id fits.
- The REST API lives in `sync-server/src/canvasApi.ts`. The agent MCP server has one file per tool group in `agent-mcp/src/tools/`.
- CI runs unit tests, Playwright on Chromium, Firefox, and WebKit, and a performance gate against the base commit.
- Main CI run 53262905047 on 2762735e was in progress at discovery.
- Constraining ADRs: ADR-0020, ADR-0151, ADR-0186, ADR-0189, ADR-0190, ADR-0197, ADR-0203, ADR-0209, ADR-0210, ADR-0236, ADR-0237.

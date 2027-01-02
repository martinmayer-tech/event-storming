# Execution Plan - Items and drawing

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000233-board-items-model
**Version:** 0.66.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-item-model.md](requirements/req-001-item-model.md) | One checked item root that syncs, undoes, and locks. |
| [req-002-item-api.md](requirements/req-002-item-api.md) | REST routes and MCP tools for items. |
| [req-003-shape-library.md](requirements/req-003-shape-library.md) | Eight shapes in twelve colours with text inside. |
| [req-004-pen-highlighter-eraser.md](requirements/req-004-pen-highlighter-eraser.md) | A pen, a highlighter, and an eraser, with two-finger pan kept. |
| [req-005-text-and-plain-stickies.md](requirements/req-005-text-and-plain-stickies.md) | Free text and plain stickies in any palette colour. |
| [req-006-items-everywhere.md](requirements/req-006-items-everywhere.md) | Items in the canvas file, snapshots, and the board image. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | The performance gate against the base commit | no regression past its threshold | the CI performance job |
| NFR-002 | Scale | Items on one canvas | at most 20,000, refused past it | unit test of the update check |
| NFR-003 | Size | Points in one stroke | at most 1,000 after simplification | unit test of the simplifier |
| NFR-004 | Security | Forged item fields that reach the live document | 0 | update check unit tests |

## API Summary

- `GET /api/v1/canvases/{canvasId}/items`: lists items in `z` order.
- `POST /api/v1/canvases/{canvasId}/items`: adds one item. The body holds `type` and the fields of that type.
- `PATCH /api/v1/canvases/{canvasId}/items/{itemId}`: changes the given fields.
- `DELETE /api/v1/canvases/{canvasId}/items/{itemId}`: deletes one item.
- MCP: `list_items`, `add_item`, `update_item`, and `delete_item`.

## Data Model Summary

The canvas document gains the `items` root (M-015, `src/board-model/docs/migrations/proposed-board-items.md`). No SQL change.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change | `src/agent-mcp/test/bin.test.ts` lists the tool names, and `src/agent-mcp/test/docs.test.ts` checks stated tool counts | U4 |
| Output change | none found | none |
| Schema or data shape change | `src/sync-server/test/update-check.test.ts` reads the root names | U3 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/board-model/test/items.test.ts`, `src/board-model/test/items-export.test.ts`, `src/sync-server/test/items-api.test.ts`, `src/agent-mcp/test/item-tools.test.ts`, `src/canvas-web/test/items.test.tsx`, `src/e2e/tests/items.spec.ts` | U1, U2, U3, U4, U5, U6 |
| Diff reader | none found | none |
| Hook change | none found | none |

The runner globs pick up the new files.

## Branch-point reads

Read from `origin/main` at `2762735e`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/items.ts` | new | U1 |
| `src/board-model/src/index.ts` | 4f77ad94 | U1 |
| `src/board-model/src/schema.ts` | 7e7d15d5 | U1 |
| `src/board-model/test/items.test.ts` | new | U1 |
| `src/board-model/src/canvasJson.ts` | 444c7f3f | U2 |
| `src/board-model/src/snapshots.ts` | 81c679cd | U2 |
| `src/board-model/src/image/boardSvg.ts` | d7206698 | U2 |
| `src/board-model/test/items-export.test.ts` | new | U2 |
| `src/sync-server/src/updateCheck.ts` | 699ae2b6 | U3 |
| `src/sync-server/src/canvasApi.ts` | 4f77ad94 | U3 |
| `src/sync-server/docs/openapi.yaml` | 0dded9b1 | U3 |
| `src/sync-server/test/items-api.test.ts` | new | U3 |
| `src/agent-mcp/src/server.ts` | d7206698 | U4 |
| `src/agent-mcp/src/apiClient.ts` | d7206698 | U4 |
| `src/agent-mcp/src/tools/items.ts` | new | U4 |
| `src/agent-mcp/test/bin.test.ts` | d7206698 | U4 |
| `src/agent-mcp/test/docs.test.ts` | d7206698 | U4 |
| `src/agent-mcp/test/item-tools.test.ts` | new | U4 |
| `src/canvas-web/src/StickyScene.tsx` | 2762735e | U5 |
| `src/canvas-web/src/CanvasPage.tsx` | 2762735e | U5 |
| `src/canvas-web/src/ToolRail.tsx` | 92a7c1f1 | U5 |
| `src/canvas-web/src/deleteUndo.ts` | b8e852be | U5 |
| `src/canvas-web/src/itemStore.ts` | new | U5 |
| `src/canvas-web/src/itemLayer.ts` | new | U5 |
| `src/canvas-web/src/itemTools.ts` | new | U5 |
| `src/canvas-web/src/ItemToolbar.tsx` | new | U5 |
| `src/canvas-web/src/ItemEditor.tsx` | new | U5 |
| `src/canvas-web/test/items.test.tsx` | new | U5 |
| `src/e2e/tests/items.spec.ts` | new | U6 |
| `docs/agent-api.md` | 0dded9b1 | U7 |
| `docs/agent-mcp.md` | d7206698 | U7 |
| `docs/decisions-index.md` | 2762735e | U7 |
| `src/board-model/docs/data-contract.md` | d52d0d40 | U7 |
| `src/board-model/component.yml` | 2762735e | U7 |
| `src/sync-server/component.yml` | 2762735e | U7 |
| `src/agent-mcp/component.yml` | d7206698 | U7 |
| `src/canvas-web/component.yml` | 2762735e | U7 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Item model (REQ-001)

- `items.test.ts`, then `items.ts` with the types, the field table, the writers, the hit test, and the simplifier. `checkRoots` and `checkChangedObjects` read the table.

### U2 - Items in the file, snapshots, and image (REQ-006)

- `items-export.test.ts`, then the file list, the snapshot copy, and the SVG drawing.

### U3 - Sync server (REQ-001, REQ-002)

- `items-api.test.ts`, then the items root and cap in the update check, the four routes, and the OpenAPI file.

### U4 - MCP tools (REQ-002)

- `item-tools.test.ts`, then the four tools, the API client calls, and the tool lists.

### U5 - Page tools (REQ-001, REQ-003, REQ-004, REQ-005)

- `items.test.tsx`, then the item store, layer, capture listener, toolbar, editor, rail group, and undo scope.

### U6 - Browser spec (REQ-003, REQ-004, REQ-005)

- `items.spec.ts` for shapes, pen, eraser, text, plain stickies, and two-finger pan on a phone viewport.

### U7 - Living docs (REQ-002)

- The agent API and MCP pages, the decisions index, the data contract, and the manifests.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/items.ts`, `src/board-model/src/index.ts`, `src/board-model/src/schema.ts`, `src/board-model/test/items.test.ts` | 1 | Every other unit reads the model | none |
| U2 | U1 | `src/board-model/src/canvasJson.ts`, `src/board-model/src/snapshots.ts`, `src/board-model/src/image/boardSvg.ts`, `src/board-model/test/items-export.test.ts` | 2 | none | none |
| U3 | U1 | `src/sync-server/src/updateCheck.ts`, `src/sync-server/src/canvasApi.ts`, `src/sync-server/docs/openapi.yaml`, `src/sync-server/test/items-api.test.ts` | 2 | none | none |
| U5 | U1 | `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/ToolRail.tsx`, `src/canvas-web/src/deleteUndo.ts`, `src/canvas-web/src/itemStore.ts`, `src/canvas-web/src/itemLayer.ts`, `src/canvas-web/src/itemTools.ts`, `src/canvas-web/src/ItemToolbar.tsx`, `src/canvas-web/src/ItemEditor.tsx`, `src/canvas-web/test/items.test.tsx` | 2 | none | none |
| U4 | U3 | `src/agent-mcp/src/server.ts`, `src/agent-mcp/src/apiClient.ts`, `src/agent-mcp/src/tools/items.ts`, `src/agent-mcp/test/bin.test.ts`, `src/agent-mcp/test/docs.test.ts`, `src/agent-mcp/test/item-tools.test.ts` | 3 | none | none |
| U6 | U3, U5 | `src/e2e/tests/items.spec.ts` | 3 | none | ports of the throwaway stack |
| U7 | U4, U6 | `docs/agent-api.md`, `docs/agent-mcp.md`, `docs/decisions-index.md`, `src/board-model/docs/data-contract.md`, `src/board-model/component.yml`, `src/sync-server/component.yml`, `src/agent-mcp/component.yml`, `src/canvas-web/component.yml` (living docs unit) | 4 | Describes what U1 to U6 built | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A window capture listener sees each pointer before PixiJS. See A-001 in the risk register.

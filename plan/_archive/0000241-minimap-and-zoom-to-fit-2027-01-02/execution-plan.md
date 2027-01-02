# Execution Plan - Navigation and organisation

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000241-minimap-and-zoom-to-fit
**Version:** 0.68.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-zoom-to-fit.md](requirements/req-001-zoom-to-fit.md) | Zoom to fit the board or the selection, with a button or a key. |
| [req-002-minimap.md](requirements/req-002-minimap.md) | A minimap of the board and the view box, with a jump on a press. |
| [req-003-mind-map.md](requirements/req-003-mind-map.md) | Topic items that grow with Tab and Enter and lay themselves out. |
| [req-004-search.md](requirements/req-004-search.md) | One search across the board, with next and previous. |
| [req-005-tags.md](requirements/req-005-tags.md) | Tags on stickies and items, with an editor and a filter. |
| [req-006-agent-api.md](requirements/req-006-agent-api.md) | REST routes and MCP tools for search, tags, topics, and fitted pictures. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | The performance gate against the base commit | no regression past its threshold | the CI performance job |
| NFR-002 | Performance | A search over 20,000 stickies | under 50 milliseconds | unit test of the search |
| NFR-003 | Performance | A layout of a 200-topic map | under 5 milliseconds on average | unit test of the layout |
| NFR-004 | Size | Tags on one entry | at most 10 names of 32 code points | unit test of the update check |
| NFR-005 | Security | Forged tag or topic fields that reach the live document | 0 | update check unit tests |

## API Summary

- `GET /api/v1/canvases/{canvasId}/search`: takes `q`, `tag`, and `limit`, and returns the matches with a total.
- `GET /api/v1/canvases/{canvasId}/tags`: returns each tag with its count.
- The sticky and item routes take `tags`. The item routes take the `topic` type with `parent` and `side`.
- `GET /api/v1/canvases/{canvasId}/image`: the `stickies` area takes item ids too.
- MCP: `search_board` and `list_tags` are new. The sticky and item tools take the new fields.

## Data Model Summary

Sticky and item entries gain an optional `tags` list, and items gain the `topic` type (M-019, `src/board-model/docs/migrations/proposed-tags-and-topics.md`). No SQL change.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change | `src/agent-mcp/test/bin.test.ts` lists the tool names, and `src/agent-mcp/test/docs.test.ts` checks stated tool counts | U3 |
| Output change | `src/canvas-web/test/board-chrome.test.tsx`, `src/canvas-web/test/smooth-board.test.tsx`, `src/canvas-web/test/icon-buttons.test.tsx`, `src/e2e/tests/board-chrome.spec.ts`, and `src/e2e/tests/icon-buttons.spec.ts` name the "Fit all stickies" button | U4, U7 |
| Schema or data shape change | none found. No test asserts the item type list or the sticky field set by name | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/board-model/test/tags.test.ts`, `src/board-model/test/mind-map.test.ts`, `src/board-model/test/board-search.test.ts`, `src/sync-server/test/search-tags-api.test.ts`, `src/agent-mcp/test/search-tags-tools.test.ts`, `src/canvas-web/test/minimap.test.tsx`, `src/canvas-web/test/mind-map-tool.test.ts`, `src/canvas-web/test/find-panel.test.tsx`, `src/e2e/tests/navigation-organisation.spec.ts` | U1 to U7 |
| Diff reader | none found | none |
| Hook change | none found | none |

The runner globs pick up the new files.

## Branch-point reads

Read from `origin/main` at `039e5314`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/items.ts` | 039e5314 | U1 |
| `src/board-model/src/schema.ts` | 039e5314 | U1 |
| `src/board-model/src/index.ts` | 039e5314 | U1 |
| `src/board-model/src/image/boardSvg.ts` | 039e5314 | U1 |
| `src/board-model/src/tags.ts` | new | U1 |
| `src/board-model/src/mindMap.ts` | new | U1 |
| `src/board-model/src/search.ts` | new | U1 |
| `src/board-model/test/tags.test.ts` | new | U1 |
| `src/board-model/test/mind-map.test.ts` | new | U1 |
| `src/board-model/test/board-search.test.ts` | new | U1 |
| `src/sync-server/src/canvasApi.ts` | 039e5314 | U2 |
| `src/sync-server/src/boardImage.ts` | d4716573 | U2 |
| `src/sync-server/docs/openapi.yaml` | 039e5314 | U2 |
| `src/sync-server/test/search-tags-api.test.ts` | new | U2 |
| `src/agent-mcp/src/tools/items.ts` | e59a0f02 | U3 |
| `src/agent-mcp/src/tools/stickies.ts` | bbccf6ca | U3 |
| `src/agent-mcp/src/tools/image.ts` | 81c679cd | U3 |
| `src/agent-mcp/src/tools/search.ts` | new | U3 |
| `src/agent-mcp/src/apiClient.ts` | e59a0f02 | U3 |
| `src/agent-mcp/src/server.ts` | e59a0f02 | U3 |
| `src/agent-mcp/test/bin.test.ts` | 039e5314 | U3 |
| `src/agent-mcp/test/docs.test.ts` | 039e5314 | U3 |
| `src/agent-mcp/test/search-tags-tools.test.ts` | new | U3 |
| `src/canvas-web/src/StickyScene.tsx` | 039e5314 | U4 |
| `src/canvas-web/src/ZoomControls.tsx` | 2ff9058e | U4 |
| `src/canvas-web/src/CanvasPage.tsx` | 039e5314 | U4 |
| `src/canvas-web/src/styles.css` | 039e5314 | U4 |
| `src/canvas-web/src/Minimap.tsx` | new | U4 |
| `src/canvas-web/src/boardExtent.ts` | new | U4 |
| `src/canvas-web/test/minimap.test.tsx` | new | U4 |
| `src/canvas-web/test/board-chrome.test.tsx` | 7e7d15d5 | U4 |
| `src/canvas-web/test/smooth-board.test.tsx` | 86c20d4a | U4 |
| `src/canvas-web/test/icon-buttons.test.tsx` | 92a7c1f1 | U4 |
| `src/canvas-web/src/itemLayer.ts` | 039e5314 | U5 |
| `src/canvas-web/src/itemTools.ts` | 039e5314 | U5 |
| `src/canvas-web/src/ItemToolbar.tsx` | 039e5314 | U5 |
| `src/canvas-web/src/ToolRail.tsx` | 039e5314 | U5 |
| `src/canvas-web/src/ItemEditor.tsx` | e59a0f02 | U5 |
| `src/canvas-web/test/mind-map-tool.test.ts` | new | U5 |
| `src/canvas-web/src/FindPanel.tsx` | new | U6 |
| `src/canvas-web/src/TagEditor.tsx` | new | U6 |
| `src/canvas-web/src/StickyOverlay.tsx` | bbccf6ca | U6 |
| `src/canvas-web/test/find-panel.test.tsx` | new | U6 |
| `src/e2e/tests/navigation-organisation.spec.ts` | new | U7 |
| `src/e2e/tests/board-chrome.spec.ts` | 00cf9fa6 | U7 |
| `src/e2e/tests/icon-buttons.spec.ts` | b8e852be | U7 |
| `docs/agent-api.md` | 039e5314 | U8 |
| `docs/agent-mcp.md` | 039e5314 | U8 |
| `docs/decisions-index.md` | 039e5314 | U8 |
| `src/board-model/docs/data-contract.md` | 039e5314 | U8 |
| `src/board-model/component.yml` | 039e5314 | U8 |
| `src/sync-server/component.yml` | 039e5314 | U8 |
| `src/agent-mcp/component.yml` | 039e5314 | U8 |
| `src/canvas-web/component.yml` | 039e5314 | U8 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Model: tags, topics, layout, and search (REQ-003, REQ-004, REQ-005)

- `tags.test.ts`, `mind-map.test.ts`, and `board-search.test.ts`, then the tag rules, the topic type, the tree layout, the search sources, and the image.

### U2 - Sync server (REQ-006)

- `search-tags-api.test.ts`, then the search and tag routes, the new fields, the item ids in the image area, and the OpenAPI file.

### U3 - MCP tools (REQ-006)

- `search-tags-tools.test.ts`, then `search_board`, `list_tags`, the new fields, and the tool lists.

### U4 - Zoom to fit and the minimap (REQ-001, REQ-002)

- `minimap.test.tsx`, then the board extent, the fit keys, the minimap, and its toggle.

### U5 - Mind maps on the page (REQ-003)

- `mind-map-tool.test.ts`, then the topic drawing and branches, the tool, Tab and Enter, and the toolbar buttons.

### U6 - Find panel and tags on the page (REQ-004, REQ-005)

- `find-panel.test.tsx`, then the Find panel, the match mark, the tag editor, the tag chips, and the filter.

### U7 - Browser spec (REQ-001 to REQ-005)

- `navigation-organisation.spec.ts` for fit, the minimap, a mind map, search, and tags, with a phone viewport.

### U8 - Living docs (REQ-006)

- The agent API and MCP pages, the decisions index, the data contract, and the manifests.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/items.ts`, `src/board-model/src/schema.ts`, `src/board-model/src/index.ts`, `src/board-model/src/image/boardSvg.ts`, `src/board-model/src/tags.ts`, `src/board-model/src/mindMap.ts`, `src/board-model/src/search.ts`, `src/board-model/test/tags.test.ts`, `src/board-model/test/mind-map.test.ts`, `src/board-model/test/board-search.test.ts` | 1 | Every other unit reads the model | none |
| U2 | U1 | `src/sync-server/src/canvasApi.ts`, `src/sync-server/src/boardImage.ts`, `src/sync-server/docs/openapi.yaml`, `src/sync-server/test/search-tags-api.test.ts` | 2 | none | none |
| U4 | U1 | `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/ZoomControls.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/src/Minimap.tsx`, `src/canvas-web/src/boardExtent.ts`, `src/canvas-web/test/minimap.test.tsx`, `src/canvas-web/test/board-chrome.test.tsx`, `src/canvas-web/test/smooth-board.test.tsx`, `src/canvas-web/test/icon-buttons.test.tsx` | 2 | none | none |
| U3 | U2 | `src/agent-mcp/src/tools/items.ts`, `src/agent-mcp/src/tools/stickies.ts`, `src/agent-mcp/src/tools/image.ts`, `src/agent-mcp/src/tools/search.ts`, `src/agent-mcp/src/apiClient.ts`, `src/agent-mcp/src/server.ts`, `src/agent-mcp/test/bin.test.ts`, `src/agent-mcp/test/docs.test.ts`, `src/agent-mcp/test/search-tags-tools.test.ts` | 3 | none | none |
| U5 | U4 | `src/canvas-web/src/itemLayer.ts`, `src/canvas-web/src/itemTools.ts`, `src/canvas-web/src/ItemToolbar.tsx`, `src/canvas-web/src/ToolRail.tsx`, `src/canvas-web/src/ItemEditor.tsx`, `src/canvas-web/test/mind-map-tool.test.ts` | 3 | none | none |
| U6 | U5 | `src/canvas-web/src/FindPanel.tsx`, `src/canvas-web/src/TagEditor.tsx`, `src/canvas-web/src/StickyOverlay.tsx`, `src/canvas-web/test/find-panel.test.tsx` | 4 | Shares the scene and page with U4 and U5 | none |
| U7 | U3, U6 | `src/e2e/tests/navigation-organisation.spec.ts`, `src/e2e/tests/board-chrome.spec.ts`, `src/e2e/tests/icon-buttons.spec.ts` | 5 | Drives the finished page | ports of the throwaway stack |
| U8 | U7 | `docs/agent-api.md`, `docs/agent-mcp.md`, `docs/decisions-index.md`, `src/board-model/docs/data-contract.md`, `src/board-model/component.yml`, `src/sync-server/component.yml`, `src/agent-mcp/component.yml`, `src/canvas-web/component.yml` (living docs unit) | 6 | Describes what U1 to U7 built | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A layout of the whole map on each add runs within one press. See A-001 in the risk register.

# Execution Plan - Connectors and snapping

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000237-connector-styles
**Version:** 0.67.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-connector-model.md](requirements/req-001-connector-model.md) | A checked connector joins any two stickies or items, with a style, an arrow, and a label. |
| [req-002-connector-routes.md](requirements/req-002-connector-routes.md) | One route function for every style, with elbows around items. |
| [req-003-connector-page.md](requirements/req-003-connector-page.md) | The connector tool and toolbar on the page. |
| [req-004-snapping.md](requirements/req-004-snapping.md) | Snapping to edges, centres, and the grid, with guides. |
| [req-005-layout.md](requirements/req-005-layout.md) | Align, distribute, and tidy a selection. |
| [req-006-agent-api.md](requirements/req-006-agent-api.md) | REST routes and MCP tools for connectors and layout. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | The performance gate against the base commit | no regression past its threshold | the CI performance job |
| NFR-002 | Performance | One elbow route among 60 obstacles | under 4 milliseconds on average | unit test of the router |
| NFR-003 | Size | Label length | at most 120 code points | unit test of the update check |
| NFR-004 | Security | Forged connector fields that reach the live document | 0 | update check unit tests |

## API Summary

- `POST /api/v1/canvases/{canvasId}/connectors`: takes optional `style`, `arrow`, and `label`. An end may name an item.
- `PATCH /api/v1/canvases/{canvasId}/connectors/{connectorId}`: changes the style, the arrow, or the label.
- `POST /api/v1/canvases/{canvasId}/layout`: takes `ids` and `action`, and moves stickies and items in one transaction.
- MCP: `add_connector` gains the fields. `update_connector` and `layout_items` are new.

## Data Model Summary

Connector entries gain three optional fields (M-018, `src/board-model/docs/migrations/proposed-connector-styles.md`). No SQL change.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change | `src/agent-mcp/test/bin.test.ts` lists the tool names, and `src/agent-mcp/test/docs.test.ts` checks stated tool counts | U4 |
| Output change | `src/board-model/test/board-image.test.ts` reads connector markup | U2 |
| Schema or data shape change | `src/board-model/test/board-objects.test.ts` and `src/sync-server/test/board-objects-api.test.ts` expect a refusal of a connector to a non-sticky | U1, U3 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/board-model/test/connector-styles.test.ts`, `src/board-model/test/connector-route.test.ts`, `src/board-model/test/layout.test.ts`, `src/sync-server/test/connector-layout-api.test.ts`, `src/agent-mcp/test/connector-layout-tools.test.ts`, `src/canvas-web/test/connector-tool.test.tsx`, `src/canvas-web/test/snapping.test.ts`, `src/e2e/tests/connectors-snapping.spec.ts` | U1 to U7 |
| Diff reader | none found | none |
| Hook change | none found | none |

The runner globs pick up the new files.

## Branch-point reads

Read from `origin/main` at `e59a0f02`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/boardObjects.ts` | b8e852be | U1 |
| `src/board-model/src/schema.ts` | e59a0f02 | U1 |
| `src/board-model/src/items.ts` | e59a0f02 | U1 |
| `src/board-model/src/canvasJson.ts` | e59a0f02 | U1 |
| `src/board-model/src/snapshots.ts` | e59a0f02 | U1 |
| `src/board-model/src/report.ts` | d4716573 | U1 |
| `src/board-model/src/arrange.ts` | f1cb337e | U1 |
| `src/board-model/src/formatGuide.ts` | 7e7d15d5 | U1 |
| `src/board-model/test/connector-styles.test.ts` | new | U1 |
| `src/board-model/src/connectorRoute.ts` | new | U2 |
| `src/board-model/src/layout.ts` | new | U2 |
| `src/board-model/src/index.ts` | e59a0f02 | U2 |
| `src/board-model/src/image/boardSvg.ts` | e59a0f02 | U2 |
| `src/board-model/src/image/boardLook.ts` | 00cf9fa6 | U2 |
| `src/board-model/test/connector-route.test.ts` | new | U2 |
| `src/board-model/test/layout.test.ts` | new | U2 |
| `src/sync-server/src/canvasApi.ts` | e59a0f02 | U3 |
| `src/sync-server/docs/openapi.yaml` | e59a0f02 | U3 |
| `src/sync-server/test/connector-layout-api.test.ts` | new | U3 |
| `src/agent-mcp/src/tools/boardObjects.ts` | 332ac66f | U4 |
| `src/agent-mcp/src/apiClient.ts` | e59a0f02 | U4 |
| `src/agent-mcp/src/server.ts` | e59a0f02 | U4 |
| `src/agent-mcp/src/summary.ts` | 7e7d15d5 | U4 |
| `src/agent-mcp/test/bin.test.ts` | e59a0f02 | U4 |
| `src/agent-mcp/test/docs.test.ts` | e59a0f02 | U4 |
| `src/agent-mcp/test/connector-layout-tools.test.ts` | new | U4 |
| `src/canvas-web/src/StickyScene.tsx` | e59a0f02 | U5 |
| `src/canvas-web/src/CanvasPage.tsx` | e59a0f02 | U5 |
| `src/canvas-web/src/boardLayers.ts` | 00cf9fa6 | U5 |
| `src/canvas-web/src/itemTools.ts` | e59a0f02 | U5 |
| `src/canvas-web/src/itemLayer.ts` | e59a0f02 | U5 |
| `src/canvas-web/src/ItemToolbar.tsx` | e59a0f02 | U5 |
| `src/canvas-web/src/ToolRail.tsx` | e59a0f02 | U5 |
| `src/canvas-web/src/deleteUndo.ts` | e59a0f02 | U5 |
| `src/canvas-web/src/styles.css` | e59a0f02 | U5 |
| `src/canvas-web/test/connector-tool.test.tsx` | new | U5 |
| `src/canvas-web/src/dragHandler.ts` | 4370b419 | U6 |
| `src/canvas-web/src/SelectionBar.tsx` | 92a7c1f1 | U6 |
| `src/canvas-web/src/snapping.ts` | new | U6 |
| `src/canvas-web/test/snapping.test.ts` | new | U6 |
| `src/e2e/tests/connectors-snapping.spec.ts` | new | U7 |
| `docs/agent-api.md` | e59a0f02 | U8 |
| `docs/agent-mcp.md` | e59a0f02 | U8 |
| `docs/decisions-index.md` | e59a0f02 | U8 |
| `src/board-model/docs/data-contract.md` | e59a0f02 | U8 |
| `src/board-model/component.yml` | e59a0f02 | U8 |
| `src/sync-server/component.yml` | e59a0f02 | U8 |
| `src/agent-mcp/component.yml` | e59a0f02 | U8 |
| `src/canvas-web/component.yml` | e59a0f02 | U8 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Connector model (REQ-001)

- `connector-styles.test.ts`, then the optional fields, item ends, `updateConnector`, the item delete cascade, the file and snapshot copy, and the flow readers.

### U2 - Routes, layout, and image (REQ-002, REQ-005)

- `connector-route.test.ts` and `layout.test.ts`, then `connectorRoute.ts`, `layout.ts`, and the SVG drawing.

### U3 - Sync server (REQ-006)

- `connector-layout-api.test.ts`, then the connector fields, the patch route, the layout route, and the OpenAPI file.

### U4 - MCP tools (REQ-006)

- `connector-layout-tools.test.ts`, then `add_connector` fields, `update_connector`, `layout_items`, and the tool lists.

### U5 - Connectors on the page (REQ-002, REQ-003)

- `connector-tool.test.tsx`, then route drawing with labels, the connector tool, selection, the toolbar, and elbow rerouting on moves.

### U6 - Snapping and arrange on the page (REQ-004, REQ-005)

- `snapping.test.ts`, then the snap function, guides, the grid toggle, and the Arrange menu.

### U7 - Browser spec (REQ-003, REQ-004, REQ-005)

- `connectors-snapping.spec.ts` for the connector tool, the toolbar, snapping, and arrange, with a phone viewport.

### U8 - Living docs (REQ-006)

- The agent API and MCP pages, the decisions index, the data contract, and the manifests.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/boardObjects.ts`, `src/board-model/src/schema.ts`, `src/board-model/src/items.ts`, `src/board-model/src/canvasJson.ts`, `src/board-model/src/snapshots.ts`, `src/board-model/src/report.ts`, `src/board-model/src/arrange.ts`, `src/board-model/src/formatGuide.ts`, `src/board-model/test/connector-styles.test.ts` | 1 | Every other unit reads the model | none |
| U2 | U1 | `src/board-model/src/connectorRoute.ts`, `src/board-model/src/layout.ts`, `src/board-model/src/index.ts`, `src/board-model/src/image/boardSvg.ts`, `src/board-model/src/image/boardLook.ts`, `src/board-model/test/connector-route.test.ts`, `src/board-model/test/layout.test.ts` | 2 | The page and server read the route and layout | none |
| U3 | U2 | `src/sync-server/src/canvasApi.ts`, `src/sync-server/docs/openapi.yaml`, `src/sync-server/test/connector-layout-api.test.ts` | 3 | none | none |
| U5 | U2 | `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/boardLayers.ts`, `src/canvas-web/src/itemTools.ts`, `src/canvas-web/src/itemLayer.ts`, `src/canvas-web/src/ItemToolbar.tsx`, `src/canvas-web/src/ToolRail.tsx`, `src/canvas-web/src/deleteUndo.ts`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/connector-tool.test.tsx` | 3 | none | none |
| U4 | U3 | `src/agent-mcp/src/tools/boardObjects.ts`, `src/agent-mcp/src/apiClient.ts`, `src/agent-mcp/src/server.ts`, `src/agent-mcp/src/summary.ts`, `src/agent-mcp/test/bin.test.ts`, `src/agent-mcp/test/docs.test.ts`, `src/agent-mcp/test/connector-layout-tools.test.ts` | 4 | none | none |
| U6 | U5 | `src/canvas-web/src/dragHandler.ts`, `src/canvas-web/src/SelectionBar.tsx`, `src/canvas-web/src/snapping.ts`, `src/canvas-web/test/snapping.test.ts` | 4 | none | none |
| U7 | U3, U6 | `src/e2e/tests/connectors-snapping.spec.ts` | 5 | Drives the finished page | ports of the throwaway stack |
| U8 | U4, U7 | `docs/agent-api.md`, `docs/agent-mcp.md`, `docs/decisions-index.md`, `src/board-model/docs/data-contract.md`, `src/board-model/component.yml`, `src/sync-server/component.yml`, `src/agent-mcp/component.yml`, `src/canvas-web/component.yml` (living docs unit) | 6 | Describes what U1 to U7 built | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A grid router over 60 nearby items runs within one drag frame. See A-001 in the risk register.

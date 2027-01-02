# Execution Plan - Rich content

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000245-rich-text
**Version:** 0.69.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-rich-text.md](requirements/req-001-rich-text.md) | Bold, italic, lists, and links in item and sticky text. |
| [req-002-images-and-files.md](requirements/req-002-images-and-files.md) | Pasted, dropped, and uploaded images and files with server storage. |
| [req-003-link-previews.md](requirements/req-003-link-previews.md) | Link cards from a guarded server fetch. |
| [req-004-tables.md](requirements/req-004-tables.md) | Table items with cell editing and row and column controls. |
| [req-005-paste-lines.md](requirements/req-005-paste-lines.md) | A text paste that places one sticky per line in a grid. |
| [req-006-agent-api.md](requirements/req-006-agent-api.md) | REST routes and MCP tools for rich content. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | The performance gate against the base commit | no regression past its threshold | the CI performance job |
| NFR-002 | Performance | A search over 20,000 stickies | under 50 milliseconds | unit test of the search |
| NFR-003 | Size | One stored file | at most 10 MB, 500 files and 200 MB a canvas | store and route tests |
| NFR-004 | Security | Private, loopback, or link-local addresses that the fetcher connects to | 0 | link fetch unit tests |
| NFR-005 | Security | Uploads served as HTML or without `nosniff` | 0 | route tests |
| NFR-006 | Performance | A link preview | answers within 6 seconds | link fetch timeout test |

## API Summary

- `POST /api/v1/canvases/{canvasId}/files`: raw bytes with `name` and `kind`. Returns the stored file with its id, media type, size, and image size.
- `GET /api/v1/canvases/{canvasId}/files/{fileId}`: the bytes with safe headers.
- `POST /api/v1/canvases/{canvasId}/links`: `url`, `x`, `y`. Fetches the preview and returns the new link item.
- `POST /api/v1/canvases/{canvasId}/items/lines`: `text`, `x`, `y`, optional `color`. Returns the new plain stickies.
- The item routes take the `image`, `file`, `link`, and `table` types, and the patch takes `cellEdits`.
- MCP: `upload_file`, `add_link`, `set_table_cells`, and `add_stickies_from_text` are new. The item tools take the new types.

## Data Model Summary

Items gain four types (M-020, `src/board-model/docs/migrations/proposed-rich-content-items.md`). The canvas database gains `canvas_files` (M-021, `src/sync-server/docs/migrations/proposed-canvas-files.md`). Both are additive.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change | `src/agent-mcp/test/bin.test.ts` lists the tool names, and `src/agent-mcp/test/docs.test.ts` checks stated tool counts | U3 |
| Output change | `src/canvas-web/test/items.test.tsx`, `src/e2e/tests/items.spec.ts`, `src/e2e/tests/connectors-snapping.spec.ts`, and `src/e2e/tests/navigation-organisation.spec.ts` drive the Draw group of the rail | U5, U6 |
| Schema or data shape change | `src/sync-server/test/storage.test.ts` and `src/sync-server/test/pg.ts` run the migrations in order | U2 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/board-model/test/rich-content.test.ts`, `src/sync-server/test/file-types.test.ts`, `src/sync-server/test/link-fetch.test.ts`, `src/sync-server/test/rich-content-api.test.ts`, `src/agent-mcp/test/rich-content-tools.test.ts`, `src/canvas-web/test/rich-text.test.tsx`, `src/canvas-web/test/board-paste.test.tsx`, `src/e2e/tests/rich-content.spec.ts` | U1 to U6 |
| Diff reader | none found | none |
| Hook change | none found | none |

The runner globs pick up the new files.

## Branch-point reads

Read from `origin/main` at `059c8f1f`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/items.ts` | 059c8f1f | U1 |
| `src/board-model/src/index.ts` | 059c8f1f | U1 |
| `src/board-model/src/search.ts` | 059c8f1f | U1 |
| `src/board-model/src/image/boardSvg.ts` | 059c8f1f | U1 |
| `src/board-model/src/richText.ts` | new | U1 |
| `src/board-model/src/tables.ts` | new | U1 |
| `src/board-model/src/pasteGrid.ts` | new | U1 |
| `src/board-model/test/rich-content.test.ts` | new | U1 |
| `src/sync-server/migrations/014_canvas_files.sql` | new | U2 |
| `src/sync-server/src/boardFiles.ts` | new | U2 |
| `src/sync-server/src/fileTypes.ts` | new | U2 |
| `src/sync-server/src/linkFetch.ts` | new | U2 |
| `src/sync-server/src/canvasApi.ts` | 059c8f1f | U2 |
| `src/sync-server/src/index.ts` | 2762735e | U2 |
| `src/sync-server/docs/openapi.yaml` | 059c8f1f | U2 |
| `src/sync-server/test/file-types.test.ts` | new | U2 |
| `src/sync-server/test/link-fetch.test.ts` | new | U2 |
| `src/sync-server/test/rich-content-api.test.ts` | new | U2 |
| `src/agent-mcp/src/tools/items.ts` | 059c8f1f | U3 |
| `src/agent-mcp/src/tools/richContent.ts` | new | U3 |
| `src/agent-mcp/src/apiClient.ts` | e59a0f02 | U3 |
| `src/agent-mcp/src/server.ts` | 059c8f1f | U3 |
| `src/agent-mcp/test/bin.test.ts` | 059c8f1f | U3 |
| `src/agent-mcp/test/docs.test.ts` | 059c8f1f | U3 |
| `src/agent-mcp/test/rich-content-tools.test.ts` | new | U3 |
| `src/canvas-web/src/itemLayer.ts` | 059c8f1f | U4 |
| `src/canvas-web/src/richTextStyle.ts` | new | U4 |
| `src/canvas-web/src/StickyScene.tsx` | 059c8f1f | U4 |
| `src/canvas-web/src/ItemEditor.tsx` | 059c8f1f | U4 |
| `src/canvas-web/src/ItemToolbar.tsx` | 059c8f1f | U4 |
| `src/canvas-web/test/rich-text.test.tsx` | new | U4 |
| `src/canvas-web/src/itemTools.ts` | 059c8f1f | U5 |
| `src/canvas-web/src/ToolRail.tsx` | 059c8f1f | U5 |
| `src/canvas-web/src/CanvasPage.tsx` | 059c8f1f | U5 |
| `src/canvas-web/src/boardFilesApi.ts` | new | U5 |
| `src/canvas-web/src/boardPaste.ts` | new | U5 |
| `src/canvas-web/src/PastePanel.tsx` | new | U5 |
| `src/canvas-web/src/styles.css` | 059c8f1f | U5 |
| `src/canvas-web/test/board-paste.test.tsx` | new | U5 |
| `src/e2e/tests/rich-content.spec.ts` | new | U6 |
| `docs/agent-api.md` | 059c8f1f | U7 |
| `docs/agent-mcp.md` | 059c8f1f | U7 |
| `docs/decisions-index.md` | 059c8f1f | U7 |
| `src/board-model/docs/data-contract.md` | 059c8f1f | U7 |
| `src/sync-server/docs/data-contract.md` | 4f77ad94 | U7 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Model: markup, new item types, tables, line grid, and search (REQ-001 to REQ-005)

- `rich-content.test.ts`, then the markup parser, the four item types, table edits, the line grid, the search sources, and the board image.

### U2 - Sync server (REQ-002, REQ-003, REQ-005, REQ-006)

- `file-types.test.ts`, `link-fetch.test.ts`, and `rich-content-api.test.ts`, then the file checks, the file store and migration, the link guard, and the routes.

### U3 - MCP tools (REQ-006)

- `rich-content-tools.test.ts`, then the upload, link, cell, and line tools, the new types, and the tool lists.

### U4 - Drawing on the page (REQ-001 to REQ-004)

- `rich-text.test.tsx`, then tagged text, the format bar and keys, Open link, and the drawing of images, file cards, link cards, and tables.

### U5 - Tools, paste, and upload on the page (REQ-002 to REQ-005)

- `board-paste.test.tsx`, then the paste rule, drop, the Upload, Paste, and Table tools, the file client, cell editing, and the table toolbar.

### U6 - Browser spec (REQ-001 to REQ-005)

- `rich-content.spec.ts` for text styles, an upload, a link card, a table, and a line paste, with a phone viewport.

### U7 - Living docs (REQ-006)

- The agent API and MCP pages, the decisions index, the data contracts, and the manifests.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/` and `src/board-model/test/rich-content.test.ts` | 1 | Every other unit reads the model | none |
| U2 | U1 | `src/sync-server/` | 2 | none | none |
| U4 | U1 | `src/canvas-web/src/itemLayer.ts`, `src/canvas-web/src/richTextStyle.ts`, `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/ItemEditor.tsx`, `src/canvas-web/src/ItemToolbar.tsx`, `src/canvas-web/test/rich-text.test.tsx` | 2 | none | none |
| U3 | U2 | `src/agent-mcp/` | 3 | none | none |
| U5 | U4 | `src/canvas-web/src/itemTools.ts`, `src/canvas-web/src/ToolRail.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/boardFilesApi.ts`, `src/canvas-web/src/boardPaste.ts`, `src/canvas-web/src/PastePanel.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/board-paste.test.tsx` | 3 | none | none |
| U6 | U3, U5 | `src/e2e/tests/rich-content.spec.ts` | 4 | Drives the finished page | ports of the throwaway stack |
| U7 | U6 | `docs/agent-api.md`, `docs/agent-mcp.md`, `docs/decisions-index.md`, `src/board-model/docs/data-contract.md`, `src/sync-server/docs/data-contract.md`, and the component manifests (living docs unit) | 5 | Describes what U1 to U6 built | none |

- `pnpm-lock.yaml`: no unit changes it. The run adds no dependency.

## Assumptions

- A whole-table write on each cell edit loses little. See A-001 in the risk register.

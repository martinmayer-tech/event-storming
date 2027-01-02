---
title: "Security report - 0000233-board-items-model"
summary: "Security review of the board items: the update check, the item routes, the MCP tools, and the page."
---
# Security report - 0000233-board-items-model

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| A forged Yjs update could store an item with extra fields, list content, or several values per key | `src/board-model/src/schema.ts` `itemEntryReason`, `src/board-model/src/items.ts` `checkItemFields` | Medium | Mitigated. The update check reads each changed entry against the type table. It refuses a foreign field, list content, and multi-value keys. |
| A client could fill a board with large strokes | `src/board-model/src/items.ts` caps, `src/sync-server/src/updateCheck.ts` | Medium | Mitigated in part. A stroke holds at most 1,000 points and a canvas 20,000 items. A Yjs message stays under 16 MiB. A board at both caps still grows large, as a board of full stickies does. |
| Item text reaches the SVG image and the page | `src/board-model/src/image/boardSvg.ts` `xmlText`, `src/canvas-web/src/itemLayer.ts`, `src/canvas-web/src/ItemEditor.tsx` | Low | Mitigated. The SVG escapes text with `xmlText`. The page draws text through PixiJS `Text` and a React `textarea`, never as HTML. The model refuses control characters. |
| The REST error names the broken rule | `src/sync-server/src/canvasApi.ts` `invalid-item` | Low | Mitigated. The reason names a rule, never stored data. The log keeps only the error code. |
| MCP tool output carries text that people typed | `src/agent-mcp/src/tools/items.ts` `list_items` | Low | Mitigated. The tool description marks item text as untrusted, as the sticky tools do. |
| The browser spec hook `window.__boardItems` | `src/canvas-web/src/CanvasPage.tsx` | Low | Mitigated. It exists only with `?hooks=1` and reads what the page already holds. It writes nothing. |

The run changes no credential handling, no file path, and no dependency.

## Risk register cross-check

- R-001 (scene speed): open until the CI performance gate runs.
- R-002 (document size): mitigated by the point cap and simplification.
- R-003 (forged items): mitigated by the update check.
- R-004 (an old live server refuses the root): open until the live server updates.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- Update the live server from 0.64.0 with `deploy/server/update.sh` before anyone draws. A 0.64.0 server refuses the `items` root.

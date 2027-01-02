---
title: "Security report - 0000241-minimap-and-zoom-to-fit"
summary: "The security review of zoom to fit, the minimap, mind maps, search, and tags."
---
# Security report - 0000241-minimap-and-zoom-to-fit

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A client could write a forged tag or topic field | `src/board-model/src/schema.ts` item and sticky rules | Medium | The update check reads `tags`, `parent`, and `side` against their rules and refuses the update. `POST /items` with a parent of `not-a-uuid` answered 400 in P3. |
| A tag name could carry direction or line separator characters that spoof text | `src/board-model/src/tags.ts` `normaliseTag` | Medium | Found in this review and fixed in 7e9752af. Names now refuse the characters that connector labels refuse. `tags.test.ts` checks U+202E, U+2066, and U+0085. |
| A tag name reaches SVG markup in the board image | `src/board-model/src/image/boardSvg.ts` `tagMarkup` | Medium | The name passes through `xmlText`, the shared escape that sticky text uses. |
| Match text or a tag reaches the page | `src/canvas-web/src/FindPanel.tsx`, `TagEditor.tsx` | Low | React renders both as text. Neither file uses `dangerouslySetInnerHTML`. The board draws chips as PixiJS text. |
| A search could tie up the server on a large board | `src/sync-server/src/canvasApi.ts` `GET /search` | Low | The query holds at most 200 characters and the page at most 500 matches. The route runs under the per-token rate limit. It builds no regular expression from input. |
| A parent loop could stall the map layout | `src/board-model/src/mindMap.ts` `treeOf` | Low | The walk marks each topic on its path and treats a loop as a root. `mind-map.test.ts` covers a two-topic loop. |
| A search query could leak into logs | `src/sync-server/src/canvasApi.ts` `GET /search` | Low | No log line holds the query, as the OpenAPI description states. |

No new dependency. No credential, file path, or query built from input. The minimap keeps one choice in `localStorage` under `es-minimap`, and that value holds no personal data.

## Risk register

- The update check and the tag rule mitigate R-003.
- The cached minimap picture, redrawn at most every 250 ms, mitigates R-002.
- The board takes Tab only while one topic is the selection, which mitigates R-001.
- The board takes Ctrl+F only while focus sits on the board or nowhere, which mitigates R-005.
- R-004 stays open until the live server updates.

## Overall risk

Low. No critical or high finding. Before production, update the live server, which runs 0.64.0, with `deploy/server/update.sh`. Until then the server refuses tags and topics from a 0.68.0 page.

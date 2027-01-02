---
title: "Security report - 0000237-connector-styles"
summary: "The security review of connector styles, routes, snapping, and layout."
---
# Security report - 0000237-connector-styles

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A client could write a connector field the server does not know | `src/board-model/src/schema.ts` connector rules | Medium | The update check reads `style`, `arrow`, and `label` against fixed lists and refuses any other key. |
| A label could carry control or direction characters that spoof text | `src/board-model/src/boardObjects.ts` `isConnectorLabel` | Medium | Labels hold 1 to 120 code points, trimmed, with no control, line separator, or direction override character. |
| A label reaches SVG markup in the board image | `src/board-model/src/image/boardSvg.ts` `connectorMarkup` | Medium | The label passes through the shared escape that the sticky text uses. `connector-route.test.ts` checks `<` and `>`. |
| A large layout body could tie up the server | `src/sync-server/src/canvasApi.ts` `POST /layout` | Low | The body holds at most 32 KiB and 500 ids. The route runs under the per-token rate limit. |
| `POST /layout` writes without the held-sticky check | `src/sync-server/src/canvasApi.ts` `POST /layout` | Low | Not mitigated. It matches `arrangeBoard`. A person's open edit still wins in the Yjs merge. |
| Elbow routing cost grows with obstacles | `src/board-model/src/connectorRoute.ts` | Low | At most 60 obstacles in a 200-pixel corridor. A unit test keeps one route under 4 ms. |

No new dependency. No credential, file path, or query built from input.

## Risk register

- The update check and the label rule mitigate R-003.
- The obstacle cap and the corridor mitigate R-002.
- R-004 stays open until the live server updates.

## Overall risk

Low. No critical or high finding. Before production, update the live server, which runs 0.64.0, with `deploy/server/update.sh`. Until then the server refuses styled connectors from a 0.67.0 page.

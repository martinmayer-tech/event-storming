---
title: "Verification report - 0000237-connector-styles"
summary: "How each acceptance criterion of bundle 3 ran, and what the run showed."
---
# Verification report - 0000237-connector-styles

## What ran

- A throwaway stack, apart from the human's stack on 8080, 1234, and 5173:
  - Keycloak 26.4 from `deploy/keycloak/` on port 18080, in the container `es-kc-237`
  - the sync server in memory on port 1240
  - the built page under `vite preview` on port 5180, with the page headers
- Playwright in Chromium ran `src/e2e/tests/connectors-snapping.spec.ts` and nine older drag and board specs through a scratch config.
- HTTP checks used the test user `alice` and a real request to each changed route.
- The MCP server ran over stdio with an editor agent token that the owner issued on the same stack.
- This Mac has no Firefox or WebKit build for Playwright. CI runs both.
- The agent stopped the stack and removed the container after the checks.

## Per criterion

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: the server refuses a bad connector | HTTP | verified | `PATCH` with style `zigzag` answered 400 `invalid-connector`. A label of 121 characters answered 400. An unknown connector id answered 404 `connector-not-found`. |
| REQ-001 AC-2: any two items join | HTTP and browser | verified | `POST /connectors` joined a shape to a plain sticky with style `elbow`, heads `both`, and a label. The browser spec joined two shapes. |
| REQ-001 AC-3: old connectors read as before | Browser | verified | The board-objects spec connected two stickies from the selection bar and drew the arrow as before. |
| REQ-002 AC-1: an elbow goes around | HTTP | verified | The board image of a canvas with a shape between the two ends held a `connector` path. The route shape itself rests on `connector-route.test.ts`. |
| REQ-002 AC-2: routes follow moves | Browser | verified | After a snapped drag, the connector stayed joined to both shapes on a second page. `connectors.test.tsx` checks the redraw point by point. |
| REQ-002 AC-3: the image matches | HTTP | verified | `GET /image?format=svg` answered 200 with the connector path. |
| REQ-003 AC-1: drag to connect | Browser | verified | The Connector tool dragged from one shape to another and stored an elbow connector. On a 390 by 844 touch viewport, one finger did the same. |
| REQ-003 AC-2: style and label | Browser | verified | **Curved**, **Heads at both ends**, and the label "approves" stored on the connector, and a second page read them. |
| REQ-003 AC-3: delete and undo | Browser | verified | **Delete** removed the connector, and Ctrl or Cmd with Z brought it back. |
| REQ-004 AC-1: edge snap | Browser | verified | A shape dropped 3 pixels off another's left edge landed on it. |
| REQ-004 AC-2: grid snap | Unit test | unverified (docs only) | No browser run turned on **Snap to grid**. `snapping.test.ts` and `connector-tool.test.tsx` cover the grid and its saved choice. |
| REQ-004 AC-3: Alt skips the snap | Browser | verified | The same drop with Alt held landed 3 pixels off the edge. |
| REQ-005 AC-1: align left | Browser and HTTP | verified | **Arrange** with align top lined up three shapes. `POST /layout` with align-top moved one of three items and answered `moved`. |
| REQ-005 AC-2: distribute | HTTP | verified | `POST /layout` with one id answered 400 `invalid-layout` with the minimum named. Even spacing rests on `layout.test.ts`. |
| REQ-005 AC-3: tidy and undo | Browser | verified | One undo put the three aligned shapes back. |
| REQ-006 AC-1: an agent styles a connector | MCP | verified | `tools/list` held 57 tools. `add_connector` stored a curved connector with the label "asks" between two items. `update_connector` set heads `none`. |
| REQ-006 AC-2: an agent lays out | MCP | verified | `layout_items` with align-left answered the one moved item. |
| REQ-006 AC-3: bad input | MCP and HTTP | verified | `update_connector` with a 121-character label answered an input error. `POST /layout` with action `spin` answered 400. |

## Other observations

- Deleting an item answered 204, and the connector at it left the list in the same change.
- The board summary of the MCP run did not show the connector label. The summary names item ends by shape and short id, and `summary.test.ts` covers that.

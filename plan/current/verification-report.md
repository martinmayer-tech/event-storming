---
title: "Verification report - 0000233-board-items-model"
summary: "How each acceptance criterion of bundle 2 ran, and what the run showed."
---
# Verification report - 0000233-board-items-model

## What ran

- A throwaway stack, apart from the human's stack on 8080, 1234, and 5173:
  - Keycloak 26.4 from `deploy/keycloak/` on port 18080, in the container `es-kc-233`
  - the sync server in memory on port 1240
  - the built page under `vite preview` on port 5180, with the page headers
- Playwright in Chromium ran `src/e2e/tests/items.spec.ts` through a scratch config.
- HTTP checks used the test user `alice` and a real request to each item route.
- The MCP server ran over stdio with an editor agent token that the owner issued on the same stack.
- This Mac has no Firefox or WebKit build for Playwright. CI runs both.

## Per criterion

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: the server refuses a bad item | HTTP | verified | `POST /items` with `colour` answered 400 `invalid-item` "unknown field colour". A stroke of 1,001 points answered 400. |
| REQ-001 AC-2: items sync | Browser | verified | A diamond added on one page showed on a second page of the same canvas. |
| REQ-001 AC-3: undo and lock | Browser and HTTP | verified | **Undo erase** brought an erased stroke back. `PATCH` with `locked: true` stored the lock. The page lock rules rest on unit tests in `items.test.tsx`. |
| REQ-002 AC-1: an agent adds an item | MCP | verified | `tools/list` held 55 tools with the four item tools. `add_item` wrote a pink sticky that `list_items` returned with the agent author mark. |
| REQ-002 AC-2: a bad body | HTTP | verified | 400 with the field named. `DELETE` of a gone item answered 404 `item-not-found`. |
| REQ-002 AC-3: a viewer reads only | HTTP | not-verifiable | No viewer share existed on the throwaway stack. A non-member got 403 on `GET`. `items-api.test.ts` covers the viewer. |
| REQ-003 AC-1: place and type | Browser | verified | Shape tool, Diamond, Green, a click, and "Approve?" stored a green diamond with that text. The tool went back to Select. |
| REQ-003 AC-2: restyle | Browser | verified | The toolbar's Green and Pink swatches set the colour of the next shape and plain sticky. Restyling a selected item rests on unit tests. |
| REQ-003 AC-3: phone | Browser | verified | On a 390 by 844 touch viewport, a tap with the Shape tool placed a shape. |
| REQ-004 AC-1: draw | Browser | verified | Two mouse drags with the Pen stored two strokes. The Pen stayed on. |
| REQ-004 AC-2: erase | Browser | verified | An Eraser drag across one stroke deleted it and left the other. **Undo erase** restored it. |
| REQ-004 AC-3: two fingers still pan | Browser | verified | Two CDP fingers dragged with the Pen on and stored no stroke. The first run stored one, and the listener fix ended it. |
| REQ-005 AC-1: free text | Browser | verified | The Text tool and "Went well" stored a text item. |
| REQ-005 AC-2: plain sticky | Browser | verified | Sticky note, Pink, and "More demos" stored a pink plain sticky. |
| REQ-005 AC-3: empty text goes | Browser | verified | A new free text left empty left no item. |
| REQ-006 AC-1: file round trip | HTTP | verified | `GET /export` held 4 items. The import path rests on `items-export.test.ts`. |
| REQ-006 AC-2: snapshot | Unit only | unverified (docs only) | `items-export.test.ts` saves and loads a snapshot with items. No browser run saved one. |
| REQ-006 AC-3: image | HTTP | verified | `GET /image?format=svg` held 4 `data-item` marks. |

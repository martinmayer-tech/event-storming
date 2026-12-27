# REQ-003: The home page lists your canvases

`/` opened a random new canvas, so a person had no way back to a canvas without its link.

## Acceptance criteria

- AC-1: `/` shows the app header, **Your canvases**, and a **New canvas** button, as in `Canvases.dc.html`.
- AC-2: **New canvas** creates a canvas and opens it. `/c/{id}` still opens a canvas.
- AC-3: the **All**, **Owned by you**, and **Shared with you** filter and a search box narrow the cards.
- AC-4: each card shows a preview in the kind colours, the name, a role badge, the phase, and the last change.
- AC-5: a person with no canvases, or no match, sees a clear empty state. A failed load shows an alert.
- AC-6: the page meets WCAG 2.2 AA, with no serious or critical axe-core finding.

## Out of scope

Deleting or archiving a canvas from the home page. Thumbnails of the real board.

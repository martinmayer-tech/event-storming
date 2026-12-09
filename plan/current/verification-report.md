---
title: "Verification Report - 0000002-eventstorming-stickies"
summary: "Each acceptance criterion, verified by running the software."
---
# Verification Report - 0000002-eventstorming-stickies

## What ran

- `pnpm --filter @event-storming/sync-server start` started the sync server on port 1234.
- Vite served `canvas-web` on `http://127.0.0.1:5173`.
- A Playwright script in Chromium drove two browser contexts on one new canvas id.
- A second Playwright script dragged a sticky on the PixiJS canvas and counted the WebSocket frames that client A sent.
- A `tsx` script ran `board-model` against two Yjs documents for the concurrent delete case.
- The agent stopped both servers afterwards.

## Results

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 kind on add, default for old stickies | Browser and script | verified | A sticky added with "Command" listed as "Command: Place order". A sticky with no kind read `domain-event`. |
| REQ-001 AC-2 update writes only changed fields | Browser | verified | One Save in client B changed text, kind, and position. Client A showed the result 3 ms later. |
| REQ-001 AC-3 delete wins over a concurrent edit | Script | verified | Document A edited and document B deleted one sticky apart. Both listed 0 stickies after the merge. |
| REQ-002 AC-1 palette sets the kind | Browser | verified | The palette started on "Domain event". Choosing "Command" added a Command sticky. |
| REQ-002 AC-2 legend names every kind | Browser | verified | The legend listed all 8 kinds in the order of ADR-0006. |
| REQ-002 AC-3 each style is legible | Browser screenshot | verified | All 8 kinds drew with their own fill and size. The Hotspot drew as a diamond. All text read clearly. |
| REQ-003 AC-1 edit text, kind, and position | Browser | verified | The edit form changed "Command: Place order" to "Domain event: Order placed" at (300, 200). |
| REQ-003 AC-2 a drag writes once | Browser | verified | A 10-step drag sent 0 frames during the move and 1 frame on release. Client B read (140, 100). |
| REQ-003 AC-3 delete removes the sticky | Browser | verified | Delete in client A removed "Policy: When paid, ship" from both lists. |
| REQ-004 AC-1 a kind reaches the second client | Browser | verified | Client B listed "Command: Place order" 28 ms after the click. |
| REQ-004 AC-2 edit and move reach the first client | Browser | verified | Client A showed the edit and the move 3 ms after Save. |
| REQ-004 AC-3 delete reaches the other client | Browser | verified | Client B showed the delete within 7 ms. |

## Extra observations

- `BrowserContext.setOffline` did not close an open WebSocket in Chromium. The concurrent case therefore ran on Yjs documents directly. The e2e suite covers it in the browser with a WebSocket gate.
- The page kept the status "Connected" through every step.

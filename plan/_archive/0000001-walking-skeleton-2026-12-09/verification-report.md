---
title: "Verification Report - 0000001-walking-skeleton"
summary: "Each acceptance criterion, verified by running the software."
---
# Verification Report - 0000001-walking-skeleton

## What ran

- `docker compose up -d --wait` started `sync-server` and `canvas-web` from images built from this branch.
- A Playwright script in Chromium drove two browser contexts against `http://localhost:5173`.
- A Hocuspocus provider script and a raw WebSocket client ran against `ws://127.0.0.1:1234`.
- `docker compose down` removed the stack afterwards.

## Results

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 empty list | Browser | verified | A new canvas showed 0 items in the "Stickies" list |
| REQ-001 AC-2 add and list | Browser | verified | "Order placed" showed in the list and on the PixiJS canvas |
| REQ-001 AC-3 convergence | Browser | verified | Both clients listed "Order placed" and "Payment taken" in one order |
| REQ-002 AC-1 two providers converge | Browser | verified | Client B listed client A's sticky 704 ms after the click |
| REQ-002 AC-2 invalid canvas id | Provider script | verified | The provider got `authenticationFailed: invalid-canvas-id` and never synced. The log held a `rejected` event. |
| REQ-002 AC-3 health check | HTTP request | verified | `GET /health` returned 200, `application/json`, `{"status":"ok"}` |
| REQ-003 AC-1 empty canvas | Browser | verified | 0 list items, and the canvas drew no sticky |
| REQ-003 AC-2 add a sticky | Browser | verified | Typing and selecting "Add sticky" listed "Order placed" |
| REQ-003 AC-3 connection status | Browser | verified | Stopping `sync-server` set the status to "Disconnected". Starting it set "Connected". |
| REQ-004 AC-1 second client within 1 s | Browser | verified | Client B listed the sticky in 704 ms |
| REQ-004 AC-2 both directions | Browser | verified | Client A listed "Payment taken" from client B |
| REQ-005 AC-1 local run | Compose | verified | Both containers reached healthy. `/health` returned 200, and `/` returned the page. |
| REQ-005 AC-2 CI checks | Workflow file | not-verifiable | GitHub Actions runs it on the pull request. P4 waits for that run. |

## Extra observations

- An edit made while the server was down stayed local, then reached a second client after the reconnect.
- A 2 MiB WebSocket message closed the socket with code 1009, so the 1 MiB cap holds.
- `/` and an invalid canvas path both redirect to a new `/c/{uuid}` canvas.

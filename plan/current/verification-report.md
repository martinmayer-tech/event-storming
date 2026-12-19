# Verification Report - 0000141-event-stream-url-token

## Started

- sync-server: a local server on a free port, with a page in Chromium as the client.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: No token in the URL | Vitest and a real browser | verified | `events.test.ts`. A valid token in the URL got 401 `invalid-token`. Chromium saw a closed socket, and the server logged `invalid-token`. |
| AC-2: Browser clients | Vitest and a real browser | verified | `events.test.ts`. Chromium opened the stream through the subprotocol list and read the snapshot. The answer named `event-storming.v1` only. |

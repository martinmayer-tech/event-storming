# Verification Report - 0000130-events-stop-late-upgrade

## Started

- An HTTP server with `createEventStreams` from the review probe `stop-race2.ts`, run with `tsx` on the fixed code.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: Late admission | CLI: the probe opens one stream, holds a second admission, calls `stop()`, then releases the auth | verified | Printed `resolved`. The late client reached `readyState` 3 with 0 messages. Before the fix it printed `stop-hung-3s` with `readyState` 1 |

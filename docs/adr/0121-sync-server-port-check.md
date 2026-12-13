---
title: "ADR 0121: Sync server port check"
summary: "The sync server checks PORT at start-up and reports a listen failure as one JSON line."
status: "proposed"
component: "sync-server"
version: "0.18.23"
---
# ADR-0121 - Sync server port check

**Feature:** 0000105-sync-server-port-check
**Decided by:** agent
**Date:** 2026-12-13T02:57:44Z

## Context

`main.ts` passed `Number(PORT)` to the server with no check. `PORT=abc` failed with `storage-unavailable`, though the store worked. A busy port raised an `error` event that Hocuspocus never handles. The process then wrote a 20-line stack. The contract says each start failure writes one JSON line (ADR-0115).

## Decision

- `main.ts` accepts `PORT` only as digits with a value from 0 to 65535. Otherwise it writes `port-config-invalid` and exits 1.
- The check runs after `DATABASE_URL` and before the TURN settings, since `PORT` has a default.
- `createSyncServer` listens for the HTTP server's `error` event while it starts, and rejects with that error. It removes the handler once the server listens.
- `main.ts` writes `{"event":"listen-failed","code":...}` for an error whose `syscall` is `listen`. Every other failure keeps `storage-unavailable`.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Rely on Node's own port check | No code | It reports `storage-unavailable` | The line misleads the operator |
| Catch `uncaughtException` in `main.ts` | One handler for all | It hides other crashes, and the store stays open | The error belongs to the start call |

## Consequences

- An operator reads the port problem in one line.
- sync-server moves to 0.18.23.

## Related ADRs

- ADR-0115 - related-to

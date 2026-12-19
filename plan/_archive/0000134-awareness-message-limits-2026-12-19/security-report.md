# Security Report - 0000134-awareness-message-limits

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| One large message still costs a decode | Hocuspocus message handling | low | The 16 MiB message cap bounds it. |
| A connection with no state yet can pin one unused forged id | `src/sync-server/src/awarenessFilter.ts` | low | The state holds one number, and it goes when the connection closes. |

- The filter never throws, so a bad update cannot close a connection.
- The log line holds the canvas id and a reason, and no state.

## Risk register cross-check

- R-001 (The hook drops a real heartbeat, and the link reconnects): mitigated. A reconnect test and the `canvas-web` echo tests pass.
- R-002 (A Hocuspocus upgrade changes the hook): mitigated. The lockfile pins Hocuspocus, and integration tests cover the hook.

## Overall risk

Low. No critical or high finding.

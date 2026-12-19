# Security Report - 0000135-signed-in-user-limits

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| A Yjs client can send document updates at any rate | `src/sync-server/src/updateCheck.ts` | low | Each message has a 16 MiB cap, and the canvas has a sticky cap. |
| Deleted stickies leave small records that no cap counts | Yjs document | low | SS-R20 records it. |
| A write to a canvas of 20,000 stickies takes about 95 ms | `src/sync-server/src/canvasApi.ts` | low | One caller may write 100 times in 10 s. A canvas at the workshop target costs far less. |

- The limiter runs after the token check and before any read of the canvas.
- The owner cap refusal names no other person and no other canvas.

## Risk register cross-check

- R-001 (A real canvas or agent meets a limit): mitigated. The sticky cap is ten times the target, and each refusal names its limit.
- R-002 (A full canvas refuses an offline edit, and the page stops): mitigated. The page checks the cap before each add, import, and undo.
- R-003 (Two claims at once pass the owner cap): mitigated. A lock per owner orders claims, and a test runs five together.

## Overall risk

Low. No critical or high finding.

# Security Report - 0000142-oversized-body-answer

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| A caller with access can make the server read up to 32 MiB per refused call | src/sync-server/src/uploadDrain.ts | low | The refusal comes after the access check, and the write limit of 100 calls in 10 s applies |

- The drain drops each chunk, so it holds no body in memory.
- The log names the route and the code, and never the body.

## Risk register cross-check

- R-001 (A caller holds sockets open with slow uploads): mitigated. The 5 s limit, and a refusal comes only after the access check.
- R-002 (The read loop change leaves a listener behind): mitigated. Tests check the listeners and run every body test.

## Overall risk

Low. No critical or high finding.

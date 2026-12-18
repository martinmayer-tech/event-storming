# Security Report - 0000130-events-stop-late-upgrade

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| Before the fix, a stream admitted during stop stayed open on a dead feed | `src/sync-server/src/events.ts` `handleUpgrade` | Low | The second `stopped` check destroys the socket |

- Injection points: none added.
- Credential handling: unchanged. The refusal logs nothing.
- Path traversal: none.
- Dependency risk: no new dependency.
- Data exposure: a refused client gets no snapshot.

## Risk register cross-check

- R-001 (stop between the check and the upgrade): mitigated. Both run in one synchronous step.

## Overall risk

Low. No critical or high finding.

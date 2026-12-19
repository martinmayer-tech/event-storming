# Security Report - 0000133-rest-access-recheck

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| A pending REST write landed after the caller lost access | `src/sync-server/src/canvasApi.ts` `write`, `sendChat`, `putTutorialProgress` | Medium | `requireAccess` runs again after the body arrives, with no await before the change |

- Injection points: none added.
- Credential handling: the second check reads the same header. No log line holds a token.
- Path traversal: none.
- Dependency risk: no new dependency.
- Data exposure: a refused caller learns only the refusal code.

## Risk register cross-check

- R-001 (An await slips in between the check and the change): mitigated. The check is the last await before the change, and a comment says so.
- R-002 (The extra reads slow each write): mitigated. The p95 test keeps its 200 ms limit.

## Overall risk

Low. No critical or high finding.

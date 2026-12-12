---
title: "Security Report - 0000065-nul-text-refused"
summary: "Security review of the NUL handling in history and tutorial progress."
---
# Security Report - 0000065-nul-text-refused

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A NUL in sticky text stopped every history write for that sticky, so its changes left no audit record. | `src/sync-server/src/history.ts:78` | Medium | Mitigated. `excerptOf` swaps U+0000 for U+FFFD before the write. |
| A deeply nested progress body overflowed the stack in `JSON.stringify` and answered 500. | `src/sync-server/src/tutorialProgress.ts` | Low | Mitigated. `isProgressRecord` refuses a body nested 32 levels or more before any walk. |
| A NUL in a progress body answered 500 after a failed insert. | `src/sync-server/src/tutorialProgress.ts` | Low | Mitigated. The check refuses it as 400 `invalid-body`. |

## Areas checked

- Injection points: none new. Every query keeps its bound parameters.
- Credential handling: unchanged. The probe used local test keys and printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The log lines keep the event, canvas id, and code only.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: open by design. ADR-0081 states the rule for any new text column.
- R-002: mitigated. `excerptOf` stays the only excerpt source, and the store test covers append and merge.

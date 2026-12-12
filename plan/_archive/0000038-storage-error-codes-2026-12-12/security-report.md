---
title: "Security Report - 0000038-storage-error-codes"
summary: "Security review of the storage-error logs in the progress and history stores."
---
# Security Report - 0000038-storage-error-codes

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A pg error message can hold the connection string | `src/sync-server/src/tutorialProgress.ts`, `src/sync-server/src/history.ts` | Low | The line takes only `errorCode(error)`. A unit test feeds a message with a password and checks the log. |
| A lost database logs one line per failed request | `src/sync-server/src/tutorialProgress.ts`, `src/sync-server/src/history.ts` | Low | The other stores log the same way. The rate limit of ADR-0049 caps progress writes. |

## Areas checked

- Injection points: none new. The queries keep their parameters.
- Credential handling: no token or connection string reaches the log.
- Path traversal: none. The change reads no file.
- Dependency risk: none. No package changed.
- Data exposure: the line holds the canvas id and the code only. The subject and the record stay out.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001 (leak in a log line): mitigated. The unit test and the live run found only three keys.
- R-002 (log flood): open, low. It matches the other stores.

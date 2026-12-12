---
title: "Security Report - 0000046-sign-out-failure"
summary: "Security review of the sign-out failure alert."
---
# Security Report - 0000046-sign-out-failure

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Before the fix, a failed sign-out gave no sign, so a person could leave a shared device signed in | `src/canvas-web/src/UserMenu.tsx:14` | Low | Mitigated. The menu shows an alert and takes a retry. |
| After a failed sign-out, the status line still reads "Connected" for a stopped session | `src/canvas-web/src/main.tsx:76` | Low | Not mitigated. The alert names the failure. Roadmap row 0000050 covers the status. |

## Areas checked

- Injection points: none new. The alert text never changes.
- Credential handling: no change. The menu never reads or logs the error.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none. The alert names no detail of the failure.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated by the alert and the retry.
- R-002: mitigated. The menu wraps, and the screenshot showed the alert on one line.

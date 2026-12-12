---
title: "Security Report - 0000050-stopped-session-status"
summary: "Security review of the stopped session status."
---
# Security Report - 0000050-stopped-session-status

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Before the fix, a stopped canvas showed "Connected" | `src/canvas-web/src/session.ts:407` | Low | Mitigated. The status line reads "Not syncing". |
| Edit controls stay active on a stopped canvas | `src/canvas-web/src/CanvasPage.tsx` | Low | Not mitigated. Edits stay local and never reach the server. The status line names the stop. |

## Areas checked

- Injection points: none new. The label is a fixed string.
- Credential handling: no change.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. Playwright passed 40.
- R-002: mitigated by the "Not syncing" label.

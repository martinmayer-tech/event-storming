---
title: "Security Report - 0000044-history-load-older-reset"
summary: "Security review of the History load older reset."
---
# Security Report - 0000044-history-load-older-reset

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A reopen lets a second older page request start while the first may still run | `src/canvas-web/src/HistoryPanel.tsx:87` | Low | The generation check drops the first answer. Each request asks for one page of 50 rows. |

## Areas checked

- Injection points: none new. The change resets a boolean.
- Credential handling: no change.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none. The panel shows the same rows as before.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001 (late older page adds rows to the new open): mitigated. The browser run found 55 unique rows after the late answer.

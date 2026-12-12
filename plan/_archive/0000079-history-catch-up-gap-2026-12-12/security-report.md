---
title: "Security Report - 0000079-history-catch-up-gap"
summary: "Security review of the History catch-up paging."
---
# Security Report - 0000079-history-catch-up-gap

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A reconnect now costs up to 4 history requests instead of 1. | `src/canvas-web/src/HistoryPanel.tsx` | Low | `MAX_CATCH_UP_PAGES` caps it, and only an open panel catches up. |

## Areas checked

- Injection points: none new. The `before` cursor comes from the server's own `next`. React escapes the excerpts.
- Credential handling: none touched. Each request takes a fresh token (ADR-0092).
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The panel shows only entries the server returned to this reader.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. `resetTo` keeps each shown row newer than the pages.
- R-002: mitigated. The catch-up reads at most 4 pages, and AC-2 checks the cursors.

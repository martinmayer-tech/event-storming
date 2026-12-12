---
title: "Security Report - 0000077-history-catch-up-upsert"
summary: "Security review of the History catch-up merge."
---
# Security Report - 0000077-history-catch-up-upsert

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| `BigInt` throws on an id that is not a decimal string. The server sends ids that match `^[0-9]{1,19}$`. | `src/canvas-web/src/HistoryPanel.tsx` | Low | The ids come only from the server's history route and push. |

## Areas checked

- Injection points: none new. React escapes the excerpt text.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The panel shows only entries the server returned to this reader.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The server and the older-page append already use id order, and a test checks the order.

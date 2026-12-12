---
title: "Security Report - 0000039-chat-length-counter"
summary: "Security review of the chat length counter."
---
# Security Report - 0000039-chat-length-counter

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| The field accepts text past the limit | `src/canvas-web/src/ChatPanel.tsx` | Low | Send runs `normaliseChatText`, and the server checks again (ADR-0035) |

## Areas checked

- Injection points: none new. The counter renders a number as text.
- Credential handling: no change.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none. The draft stays in memory.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001 (counter disagrees with the server): open, low. Send keeps its check.
- R-002 (screen reader noise): mitigated. The counter sits outside any live region.

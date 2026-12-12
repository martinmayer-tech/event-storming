---
title: "Security Report - 0000080-chat-restart-catch-up"
summary: "Security review of the Chat catch-up with no after cursor."
---
# Security Report - 0000080-chat-restart-catch-up

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A reconnect now reads up to 200 messages instead of the gap. | `src/canvas-web/src/ChatPanel.tsx` | Low | The server caps chat at 200 messages, and only an open panel catches up. |

## Areas checked

- Injection points: none new. React renders chat text as text.
- Credential handling: none touched. Each request takes a fresh token (ADR-0092).
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The server returns only messages near the view centre to a member of the canvas.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: accepted. The page stays within the server's cap of 200.
- R-002: open by design. Old rows can stay only when no new-run message falls below the shown `seq`, and no new message goes missing.

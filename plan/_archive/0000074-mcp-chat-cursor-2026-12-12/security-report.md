---
title: "Security Report - 0000074-mcp-chat-cursor"
summary: "Security review of the numeric read_chat cursor."
---
# Security Report - 0000074-mcp-chat-cursor

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| None. `after` gains a number form with the same 15-digit bound. | `src/agent-mcp/src/tools/chat.ts` | Low | Not applicable |

## Areas checked

- Injection points: `after` reaches the query through `URLSearchParams` as a decimal string. The schema refuses negative, fractional, and 16-digit numbers before any request.
- Credential handling: unchanged. The probe printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The tool returns the same chat page as before.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The schema caps the number at 999,999,999,999,999, and the server checks 15 digits too.

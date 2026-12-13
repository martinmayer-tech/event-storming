---
title: "Security Report - 0000107-mcp-send-chat-check"
summary: "Security review of the MCP send_chat check fix."
---
# Security Report - 0000107-mcp-send-chat-check

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| The tool could send text the server refuses | `src/agent-mcp/src/tools/chat.ts:50` | Low | The schema runs the server's own check. The server still checks every request. |

## Areas checked

- Injection points: chat text goes as a JSON string. The server checks it again.
- Credential handling: none touched. The error message holds no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: open by design. The message names each rule.

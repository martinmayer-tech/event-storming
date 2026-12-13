---
title: "Security Report - 0000117-mcp-feed-forbidden-ends-access"
summary: "Security review of the MCP feed 403 rule."
---
# Security Report - 0000117-mcp-feed-forbidden-ends-access

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A removed member's MCP feed retried with no end and hid the loss of access | `src/agent-mcp/src/changeFeed.ts` | Low | Mitigated. A 403 `forbidden` refusal ends access, and `get_changes` returns `401 access-lost`. |

## Areas checked

- Injection points: none. The rule reads the status and the error code.
- Credential handling: the `access-lost` log line holds the code, never the token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: accepted. A restart of the MCP process reconnects.

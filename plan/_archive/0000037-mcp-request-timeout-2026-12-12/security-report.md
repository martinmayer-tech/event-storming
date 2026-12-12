---
title: "Security Report - 0000037-mcp-request-timeout"
summary: "Security review of the 30 s limit on agent-mcp API calls."
---
# Security Report - 0000037-mcp-request-timeout

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| The server may still apply a write after the client gives up | `src/agent-mcp/src/apiClient.ts`, `once` | Low | The agent reads the canvas before it retries. Imports add no duplicates on repeat. |
| The timeout error could leak request detail | `src/agent-mcp/src/apiClient.ts`, `once` | Low | The error carries only status 0 and the code `timeout`. It holds no token, URL, or cause. |

## Areas checked

- Injection points: none new. The limit takes no user input.
- Credential handling: no change. The live run's stderr held no token.
- Path traversal: none. The change reads no file.
- Dependency risk: none. `AbortSignal.timeout` comes from Node.js itself.
- Data exposure: none new. The log holds the code only.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001 (slow import passes 30 s): open, low. The agent sees `0 timeout` and may retry.
- R-002 (write applies after the client gives up): open, low. The agent reads the canvas before a retry.

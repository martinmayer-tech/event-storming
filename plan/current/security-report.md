---
title: "Security Report - 0000058-mcp-feed-renewal-retry"
summary: "Security review of the MCP change feed renewal retry."
---
# Security Report - 0000058-mcp-feed-renewal-retry

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A provider that answers a dead refresh token with a 5xx keeps the feed retrying. | `src/agent-mcp/src/changeFeed.ts:179` | Low | Mitigated. The backoff caps at 30 s. The sync server checks each token, so the feed reads nothing without a valid one. |
| The new log field `refused` adds one boolean to `token-renewal-failed`. | `src/agent-mcp/src/tokenSource.ts:105` | Low | Mitigated. The line carries the canvas id, the status, and the boolean. It holds no token. |

## Areas checked

- Injection points: none. The result rests on a numeric status compare at `tokenSource.ts:103`.
- Credential handling: unchanged. The refresh token stays in process memory. The live check printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated by the 30 s backoff cap and the `token-renewal-failed` log line.

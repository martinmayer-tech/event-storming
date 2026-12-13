---
title: "Security Report - 0000115-mcp-url-query-fragment"
summary: "Security review of the MCP base URL check."
---
# Security Report - 0000115-mcp-url-query-fragment

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A base URL with user info or a query broke every tool, and a fragment stopped the process with a stack trace | `src/agent-mcp/src/config.ts` | Low | Mitigated. The config check refuses a `?`, a `#`, or user info with the one-line error. |

## Areas checked

- Injection points: none. The check reads the URL parts and builds no request from a refused value.
- Credential handling: the error line names the variable and never the value, so user info never reaches stderr.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: accepted. A bare trailing `#` gets the config error that names the variable.
- R-002: mitigated. The check refuses user info before any request.

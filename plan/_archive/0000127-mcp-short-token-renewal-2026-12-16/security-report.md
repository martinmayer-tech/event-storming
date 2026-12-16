# Security Report - 0000127-mcp-short-token-renewal

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A provider can send a huge or negative `expires_in` | `src/agent-mcp/src/tokenSource.ts` | Low | The lead is clamped to 0 to 60 s. A wrong lifetime only moves the renewal time, and a 401 still renews and retries. |

- Injection points: none new. The source reads only a number from the provider body.
- Credential handling: unchanged. No log line holds a token.
- Path traversal: none.
- Dependency risk: no new dependency.
- Data exposure: none.

## Overall risk

Low. No critical or high finding.

## Risk register

- R-001: mitigated by the 401 retry from ADR-0034.

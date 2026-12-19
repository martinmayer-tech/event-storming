# Security Report - 0000140-mcp-token-endpoint-check

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| A provider may name a token endpoint on any `https` host | `src/agent-mcp/src/tokenSource.ts` | low | The operator picks the provider, and some providers serve tokens from another host. |

- The log holds no address from the discovery document, because a provider controls that text.

## Risk register cross-check

- R-001 (A provider answers discovery with a redirect): accepted. The guide asks for the final issuer address.

## Overall risk

Low. No critical or high finding.

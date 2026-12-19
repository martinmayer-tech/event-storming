# Verification Report - 0000140-mcp-token-endpoint-check

## Started

- small local HTTP servers: the tests started them to stand in for a provider.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: Protected endpoint | Vitest | verified | `token-source.test.ts`. Four unprotected endpoints got no request, and the log held `insecure-endpoint` with no address. |
| AC-2: No redirect | Vitest with real local servers | verified | `token-source.test.ts`. The second server saw no request after a redirect from discovery or from the token endpoint. |

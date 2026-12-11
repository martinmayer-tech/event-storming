# Verification report - MCP token renewal

**Feature:** 0000023-mcp-token-renewal

## What ran

- The local test Keycloak, container `event-storming-keycloak-1`, with realm `eventstorming`. Its access tokens last 300 s.
- A sync server from `src/sync-server/src/main.ts` on port 1299, with memory storage and the Keycloak key set.
- A `tsx` script that took tokens for test user `alice` through the `e2e-cli` client. It then drove `createRefreshingTokenSource`, `createApiClient`, `createChangeFeed`, and `parseConfig` from `src/agent-mcp/src/`.
- The script stopped the sync server at the end.

## Results

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| AC-1: renewal 60 s before `exp` | CLI script against Keycloak | verified | With the clock 30 s before `exp`, `current()` returned a new token. The userinfo endpoint accepted it with 200. With a fresh token, `current()` kept the same token. A second renewal with the rotated refresh token also returned a new token, and userinfo gave 200. |
| AC-2: one renewal after 401 or a refused stream | CLI script against the sync server | verified | A bad token got `401 invalid-token`. The API client renewed once and retried. The retry got `404 canvas-not-found`, so the server accepted the new token. The feed logged `stream-refused` 401, then `token-renewed`, then a reconnect that passed the token check. A dead refresh token logged `token-renewal-failed` with status 400 and kept `401 invalid-token`. |
| AC-3: all-or-none variables, nothing logged | CLI script | verified | No renewal variables gave a config with no renewal. The issuer alone failed with `EVENT_STORMING_OIDC_CLIENT_ID is missing`. No log line held an access token or a refresh token. |

Not verifiable: none.

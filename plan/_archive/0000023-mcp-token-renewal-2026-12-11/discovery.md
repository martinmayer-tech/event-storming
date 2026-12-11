---
title: "Discovery - 0000023-mcp-token-renewal"
summary: "Raw findings for the MCP server that loses access when its OpenID Connect token expires."
---
# Discovery - 0000023-mcp-token-renewal

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000022-performance-gate-time-2026-12-11/` exists |
| Git pre-flight | `ccr-faa7b161-q4ts8j`, reset to `origin/main` (`836be83`) after PR #21 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.13.1`
- Repo instructions (`ravintio-overrides/instructions/`): None
- Constraining ADRs: 0013 (OIDC sign-in and token check), 0016 (reconnect and token renewal), 0022 (MCP server for agents).
- Backlog 0000023 is this row. 0000024 and 0000025 serve rows 21 and 22, so they stay.
- `src/agent-mcp/src/config.ts` reads `EVENT_STORMING_TOKEN` once. `apiClient.ts` and `changeFeed.ts` send that one token for the life of the process.
- The sync server closes an event stream with 4401 when the token expires (`src/sync-server/src/events.ts:31`). The feed treats 4401 as final access loss (quirk Q-7).
- Agent tokens never expire. Only an OpenID Connect access token hits this.
- The Keycloak test realm has the public client `e2e-cli` with direct access grants, so a test can get a refresh token.

## Light self-check

- Expected behaviour: with `EVENT_STORMING_OIDC_ISSUER`, `EVENT_STORMING_OIDC_CLIENT_ID`, and `EVENT_STORMING_REFRESH_TOKEN` set, the process renews the access token before expiry. A 401 or a 4401 close triggers one renewal, then a retry or a reconnect.
- Acceptance check: a process started with a short-lived token keeps working past its expiry. Without the three variables, behaviour stays as now.
- Version bump: minor, to 0.14.0. The MCP server gains configuration.

---
title: "ADR 0034: MCP token renewal"
summary: "The MCP server renews an OpenID Connect access token with a refresh token, before expiry and after a 401 or a 4401 close."
status: "accepted"
component: "agent-mcp"
version: "0.14.0"
---
# ADR-0034 - MCP token renewal

**Feature:** 0000023-mcp-token-renewal
**Component:** agent-mcp
**Decided by:** agent
**Date:** 2026-12-11T03:44:06Z

## Context

`agent-mcp` reads one token at start (ADR-0022). A person may run it with their own OpenID Connect access token. That token expires after minutes, and the sync server then closes the event stream with 4401 and refuses API calls. The process can only report `401 access-lost` until a restart.

## Decision

- Three optional variables turn renewal on: `EVENT_STORMING_OIDC_ISSUER`, `EVENT_STORMING_OIDC_CLIENT_ID`, and `EVENT_STORMING_REFRESH_TOKEN`. Set all three or none.
- The issuer follows the sync server URL rule: `https`, or `http` to a loopback host.
- A token source reads `token_endpoint` from the issuer's discovery document. It posts `grant_type=refresh_token` with the client id, as a public client.
- The source renews 60 s before the access token's expiry. It takes the expiry from `expires_in`, or else from the JWT `exp` claim.
- It keeps a rotated refresh token in memory.
- After a 401 `invalid-token` reply, the process renews once and retries the call once.
- After a 4401 close or a refused upgrade with 401, the process renews once and reconnects the feed. The reconnect marks `gap` true, as any reconnect does.
- If renewal fails, the current access-lost behaviour stays. The log reads `token-renewal-failed` and names no token.
- Without the variables, the token stays static.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A token command the process runs | Works with any provider | Runs an arbitrary command from the environment | Wider attack surface than one HTTPS call |
| Tell people to use agent tokens only | No code | A person loses their own identity in the history | The north star lets humans and agents collaborate under their own identity |
| Sign-in inside the MCP process | No refresh token to copy | Needs a browser from a stdio process | Out of scope for a child process |

## Consequences

**Positive:**
- An MCP agent run under a person's sign-in keeps access while the refresh token lives.

**Negative:**
- A refresh token in the environment is a long-lived secret. The docs point to the host's secret store.

## Related ADRs

- ADR-0013 - related-to
- ADR-0016 - related-to
- ADR-0022 - amends

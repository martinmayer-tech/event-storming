# Design - 0000023-mcp-token-renewal

## Feature
- Problem: an MCP server started with an OpenID Connect access token loses access when the token expires.
- Adoption mode: standard-iterative (signal: archive of 0000022 exists)
- Feature ID: 0000023-mcp-token-renewal
- Discovery: see `plan/current/discovery.md`
- Version: 0.14.0 (minor, new optional configuration)

## Product Layer
- User stories:
  - US-001: As a person who runs an MCP agent under my own sign-in, I keep it working past token expiry without a restart.
- Acceptance criteria confirmed: 3
  - AC-1: with the three renewal variables set, the process renews the access token 60 s before its `exp`. Later requests and streams use the new token.
  - AC-2: a 401 `invalid-token` reply or a 4401 close triggers one renewal. The call retries once, or the feed reconnects. If renewal fails, the current access-lost behaviour stays.
  - AC-3: the renewal variables are all-or-none, validated like the others, and never logged. Without them the process behaves as before.
- Constraints: ADR-0013, ADR-0016, ADR-0022
- Integrations: the OpenID Connect provider's discovery document and token endpoint

## Architecture Layer
- Latency target: not applicable
- Availability target: the process keeps access while the refresh token is valid
- Scalability target: not applicable
- Security: the issuer URL follows the same `https` or loopback rule as the sync server URL. Tokens stay out of logs and tool results.
- Data privacy: no regulated data
- Observability: log events `token-renewed` and `token-renewal-failed`, with no token
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js, zod, Vitest
- Components: `agent-mcp` owns the token source
- Data ownership: no change
- Deployment: no change
- API versioning: no change. The token endpoint follows OAuth 2.0 (RFC 6749 section 6).

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: a token source with refresh, its use in the API client and the change feed, config, tests, and docs
- Out: the sign-in flow that obtains the first refresh token, client secrets
- Deferred: none

## Assumptions
- The provider rotates or keeps the refresh token, and returns `expires_in`. Impact if wrong: the process falls back to the JWT `exp`.

## Risks
- A refresh token in the environment is a long-lived secret: likelihood medium, impact medium. The docs tell the person to keep it in the host's secret store, like the access token.

## Dependencies
- Upstream: PR #21
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - token-renewal | ravintio-implement | A token source with unit tests, then wiring with integration tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 11 Dec 2026 @ 03:44 AM UTC

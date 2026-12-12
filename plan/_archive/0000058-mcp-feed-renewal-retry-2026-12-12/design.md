# Design - 0000058-mcp-feed-renewal-retry

## Feature
- Problem: one network failure during a token renewal makes `get_changes` refuse until the MCP process restarts.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000057)
- Feature ID: 0000058-mcp-feed-renewal-retry
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.3, and the product 0.24.13.

## Product Layer
- User stories:
  - US-001: As an agent on a canvas, I keep my change feed through a short identity provider outage. I never restart the MCP process for a blip.
  - US-002: As an agent whose refresh token the provider refused, I see `401 access-lost` at once, so I know to sign in again.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0034
- Integrations: the identity provider token endpoint

## Architecture Layer
- Latency target: the feed retries on its reconnect backoff, from 1 s to 30 s
- Availability target: the feed survives a provider outage of any length while the refresh token lives
- Scalability target: at most one renewal per reconnect attempt
- Security: unchanged. A refused grant still ends access.
- Data privacy: unchanged. The log names the status only.
- Observability: `token-renewal-failed` gains `refused`
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (agent-mcp runs as a stdio process)
- Components:
  - agent-mcp: the token source gains `renewResult()`, which resolves `renewed`, `refused`, or `unreachable`. `renew()` keeps its boolean.
  - agent-mcp: the change feed ends access only for `refused`. For `unreachable` it waits on its backoff and connects again.
- Dependency order: the token source, the feed, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none. The MCP tools keep their shapes.

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: `tokenSource.ts`, `changeFeed.ts`, their tests, and docs
- Out: the API client, whose failed call the agent can repeat
- Deferred: none

## Assumptions
- The provider answers a refused refresh token with status 400 or 401. Impact if wrong: the feed retries in place of ending access.

## Risks
- A provider that answers a dead refresh token with a 5xx keeps the feed retrying: likelihood low, impact low. Mitigation: the backoff caps at 30 s, and each failure logs `token-renewal-failed`.

## Dependencies
- Upstream: ADR-0034 (MCP token renewal)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - renewal-result | ravintio-implement | Token source change |
| REQ-002 - feed-retry | ravintio-implement | Feed change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 09:55 AM UTC

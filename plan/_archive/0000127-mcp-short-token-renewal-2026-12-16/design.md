# Design - 0000127-mcp-short-token-renewal

## Feature
- Problem: an MCP agent whose provider issues tokens of 60 s or less renews on every call, which loads the provider and slows each call.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000126)
- Feature ID: 0000127-mcp-short-token-renewal
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.16. The product 0.24.79.

## Product Layer
- User stories:
  - US-001: As an agent operator, I use a provider with short tokens, so that calls skip needless renewals.
- Acceptance criteria confirmed: 2. A short token renews at half its lifetime. A long token keeps the 60 s lead.
- Constraints: ADR-0034 renewal stays in place
- Integrations: the OpenID Connect token endpoint

## Architecture Layer
- Latency target: a call within the first half of a short token's lifetime sends 0 renewal requests
- Availability target: unchanged
- Scalability target: provider load falls to at most 2 renewals per token lifetime
- Security: unchanged. No log line holds a token.
- Data privacy: unchanged
- Observability: the `token-renewed` log line stays
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node (agent-mcp)
- Components:
  - agent-mcp: `tokenSource.ts` keeps the lifetime of each token. It renews when the time left is at most the smaller of 60 s and half the lifetime.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: the renewal lead, its tests, and the docs
- Out: retry backoff after a failed renewal
- Deferred: none

## Assumptions
- A provider lifetime is positive. Impact if wrong: a lifetime of 0 renews on each call, as today.

## Risks
- A clock jump makes the lifetime wrong: likelihood low, impact low. Mitigation: the next 401 renews and retries.

## Dependencies
- Upstream: ADR-0034
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-short-token-renewal | ravintio-implement | one module with unit tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 16 Dec 2026 @ 09:37 PM UTC

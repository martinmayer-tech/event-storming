# Design - 0000102-mcp-agent-token-expiry-doc

## Feature
- Problem: the MCP guide says an agent token never expires, but it expires after 90 days by default.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000101)
- Feature ID: 0000102-mcp-agent-token-expiry-doc
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.5, and the product 0.24.57.

## Product Layer
- User stories:
  - US-001: As an agent operator, I learn from the MCP guide that an agent token expires, so I plan a new one.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0086, ADR-0117
- Integrations: the MCP guide

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (e2e repo guard)
- Components:
  - e2e: the agent doc guard checks the MCP guide against the expiry constants.
  - docs: the MCP guide states the expiry and that renewal does not apply.
- Dependency order: the guard, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/e2e/
- docs/

## Scope
- In: the MCP guide sentence and a guard test
- Out: token expiry itself, which stays as it is
- Deferred: none

## Assumptions
- The MCP process cannot renew an agent token. Impact if wrong: the guide misses a renewal path.

## Risks
- The guard reads constants with a pattern: likelihood low, impact low. Mitigation: it fails when the pattern finds nothing.

## Dependencies
- Upstream: ADR-0086, ADR-0117
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-agent-token-expiry-doc | ravintio-implement | doc fix with a guard |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 02:15 AM UTC

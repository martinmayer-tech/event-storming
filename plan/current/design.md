# Design - 0000117-mcp-feed-forbidden-ends-access

## Feature
- Problem: the MCP change feed retries forever when the server refuses the stream with 403 `forbidden`, and `get_changes` returns empty pages, not `401 access-lost`.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000116)
- Feature ID: 0000117-mcp-feed-forbidden-ends-access
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.15, and the product 0.24.72.

## Product Layer
- User stories:
  - US-001: As an agent operator, I read `401 access-lost` from `get_changes` once the token holder is no longer a member.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0022, ADR-0034, ADR-0074
- Integrations: the MCP change feed

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: the feed logs `access-lost` with code 403
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (agent-mcp)
- Components:
  - agent-mcp: a refused upgrade with 403 `forbidden` ends access at once. A renewed token cannot restore membership.
  - docs: the MCP guide, the agent-mcp contract, and the living docs state the rule.
- Dependency order: the test, then the feed, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: the feed refusal rule, its tests, and the docs
- Out: other refusal codes, such as 404 or 500, which keep the backoff
- Deferred: none

## Assumptions
- The server sends 403 `forbidden` on the stream only when the caller holds no role on the canvas. Impact if wrong: a passing 403 ends access until a restart.

## Risks
- A member regains access after the feed stops: likelihood low, impact low. Mitigation: a restart of the MCP process reconnects.

## Dependencies
- Upstream: ADR-0022, ADR-0034, ADR-0074
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-feed-forbidden-ends-access | ravintio-implement | feed rule fix with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 02:46 PM UTC

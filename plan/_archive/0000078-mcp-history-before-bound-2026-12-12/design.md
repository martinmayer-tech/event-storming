# Design - 0000078-mcp-history-before-bound

## Feature
- Problem: `get_history` accepts a `before` above the server's bound and sends it. The server refuses it with 400 `invalid-query`.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000077)
- Feature ID: 0000078-mcp-history-before-bound
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.7, and the product 0.24.33.

## Product Layer
- User stories:
  - US-001: As an MCP agent, I get an input error with no request for a `before` above the server bound.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0023
- Integrations: the history route

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. `before` stays bounded.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (agent-mcp)
- Components:
  - agent-mcp: `get_history` refuses a `before` above 9223372036854775807 in its schema.
  - sync-server: the OpenAPI text for `before` states the bound. No code change.
- Dependency order: agent-mcp, then docs.
- Data ownership: agent-mcp owns no stored data.
- Deployment: unchanged
- API versioning: none. Every `before` the server accepts still passes.

## Component Paths
- src/agent-mcp/
- src/sync-server/docs/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the `before` schema, its tests, and docs
- Out: server history route changes
- Deferred: none

## Assumptions
- No agent relies on the server error for a large `before`. Impact if wrong: none, since both give an error.

## Risks
- The refinement drops the pattern from the tool's JSON schema: likelihood low, impact low. Mitigation: a test reads the listed schema.

## Dependencies
- Upstream: ADR-0023
- Downstream: MCP hosts that call `get_history`
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - history-before-bound | ravintio-implement | MCP tool change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 7:33 PM UTC

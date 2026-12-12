# Design - 0000090-mcp-sticky-id-schema-case

## Feature
- Problem: the MCP tool schemas advertise a sticky id pattern that refuses the upper-case ids the tools return.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000089)
- Feature ID: 0000090-mcp-sticky-id-schema-case
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.9, and the product 0.24.45.

## Product Layer
- User stories:
  - US-001: As an agent host that checks tool arguments, I can pass back every sticky id a tool returned.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0022, ADR-0077
- Integrations: MCP `tools/list` and the sticky tools

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The pattern still allows hex digits and hyphens only.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (agent-mcp)
- Components:
  - agent-mcp: the id pattern lists both hex cases and drops the `i` flag, so the JSON Schema keeps its meaning.
- Dependency order: agent-mcp, then docs.
- Data ownership: none. The schema reads no stored data.
- Deployment: unchanged
- API versioning: none. The tool accepts the same ids as before.

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: the id pattern, its test, and the docs that state it
- Out: other patterns. The history `before` pattern holds digits only.
- Deferred: none

## Assumptions
- No other agent-mcp schema relies on a regex flag. Impact if wrong: that schema has the same gap, and the run checks each regex.

## Risks
- A later pattern adds a flag again: likelihood low, impact low. Mitigation: a test checks the advertised pattern against an upper-case id.

## Dependencies
- Upstream: ADR-0022, ADR-0077
- Downstream: MCP hosts that check arguments against `inputSchema`
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-sticky-id-schema-case | ravintio-implement | schema fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 11:04 PM UTC

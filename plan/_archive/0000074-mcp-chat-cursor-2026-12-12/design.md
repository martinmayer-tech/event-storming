# Design - 0000074-mcp-chat-cursor

## Feature
- Problem: `read_chat` returns its cursor as a number but takes `after` only as a string. An agent that passes the cursor back, as the description says, gets an input error.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000073)
- Feature ID: 0000074-mcp-chat-cursor
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.6, and the product 0.24.29.

## Product Layer
- User stories:
  - US-001: As an MCP agent, I pass the `read_chat` cursor back as `after` and read only newer messages.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0035
- Integrations: the chat route

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. `after` stays bounded to 15 digits.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (agent-mcp)
- Components:
  - agent-mcp: `read_chat` takes `after` as a non-negative integer or a digit string. It sends the decimal string to the server.
- Dependency order: agent-mcp, then docs.
- Data ownership: agent-mcp owns no stored data.
- Deployment: unchanged
- API versioning: none. The string form still works.

## Component Paths
- src/agent-mcp/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the `after` schema, its tests, and docs
- Out: server chat route changes
- Deferred: none

## Assumptions
- No agent relies on the input error for a numeric `after`. Impact if wrong: none, since the error blocked the documented use.

## Risks
- A number above 15 digits reaches the server: likelihood low, impact low. Mitigation: the schema caps the number at 999,999,999,999,999.

## Dependencies
- Upstream: ADR-0035
- Downstream: MCP hosts that call `read_chat`
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - numeric-chat-cursor | ravintio-implement | MCP tool change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 6:29 PM UTC

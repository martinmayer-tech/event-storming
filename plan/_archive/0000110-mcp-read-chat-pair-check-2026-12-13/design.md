# Design - 0000110-mcp-read-chat-pair-check

## Feature
- Problem: MCP `read_chat` refuses `x` without `y` with a text that lacks the `MCP error -32602:` prefix the MCP guide states.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000109)
- Feature ID: 0000110-mcp-read-chat-pair-check
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.13, and the product 0.24.65.

## Product Layer
- User stories:
  - US-001: As an MCP host, I match one error prefix for every bad tool input, including a lone chat coordinate.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0022, ADR-0090
- Integrations: MCP hosts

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
- Build target: node (agent-mcp)
- Components:
  - agent-mcp: the `read_chat` input schema refines the x and y pair, and the handler check goes.
  - docs: the agent-mcp contract states the SDK text.
- Dependency order: the test, then the code, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: the `read_chat` input schema, its test, and the contract line
- Out: the chat route, which stays as it is
- Deferred: none

## Assumptions
- The SDK lists a refined object schema with its properties, as it does for `update_sticky`. Impact if wrong: hosts lose the field list.

## Risks
- A refined schema could drop field descriptions from the tool list: likelihood low, impact medium. Mitigation: a test reads the listed schema.

## Dependencies
- Upstream: ADR-0022, ADR-0090
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-read-chat-pair-check | ravintio-implement | schema fix with a test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 12:32 PM UTC

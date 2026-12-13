# Design - 0000095-mcp-doc-tool-count

## Feature
- Problem: the agent setup page and the README state 12 MCP tools, while the server lists 14.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000094)
- Feature ID: 0000095-mcp-doc-tool-count
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.10, and the product 0.24.50.

## Product Layer
- User stories:
  - US-001: As a person who sets up an agent, I read the true tool count and every tool group.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0035
- Integrations: none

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
  - agent-mcp: the docs test checks each stated tool count against the tool list.
- Dependency order: test, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- docs/
- README.md

## Scope
- In: the stated tool counts, the tool groups in the README and scope, and a docs test
- Out: the tool code, which already lists 14
- Deferred: none

## Assumptions
- Every count claim uses the form "N tools". Impact if wrong: the test misses a claim in another form.

## Risks
- A later tool changes the count again: likelihood medium, impact low. Mitigation: the new test fails until each doc agrees.

## Dependencies
- Upstream: ADR-0035
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-doc-tool-count | ravintio-implement | docs fix with a guard test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 12:24 AM UTC

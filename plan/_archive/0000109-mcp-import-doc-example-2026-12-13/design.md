# Design - 0000109-mcp-import-doc-example

## Feature
- Problem: the MCP guide shows an `import_canvas` example that the server refuses with 400 `invalid-canvas-file`.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000108)
- Feature ID: 0000109-mcp-import-doc-example
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.12, and the product 0.24.64.

## Product Layer
- User stories:
  - US-001: As an agent operator, I copy the MCP guide import example and it imports.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0022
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
- Build target: node (agent-mcp doc guard)
- Components:
  - agent-mcp: the doc guard parses the guide's import example with the shared canvas file parser.
  - docs: the MCP guide shows a full canvas file.
- Dependency order: the guard, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: the MCP guide example and a guard test
- Out: the import route and parser, which stay as they are
- Deferred: none

## Assumptions
- The other tool examples in the guide pass their schemas. Impact if wrong: a later hunt pass finds them.

## Risks
- The guard finds the example by its tool name: likelihood low, impact low. Mitigation: it fails when it finds no example.

## Dependencies
- Upstream: ADR-0022
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-import-doc-example | ravintio-implement | doc fix with a guard |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 12:15 PM UTC

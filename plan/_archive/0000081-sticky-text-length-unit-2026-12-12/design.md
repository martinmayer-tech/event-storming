# Design - 0000081-sticky-text-length-unit

## Feature
- Problem: the MCP sticky tools and the OpenAPI spec count text in code points. The server counts UTF-16 code units, so an agent's emoji text passes the tool and fails at the server.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000080)
- Feature ID: 0000081-sticky-text-length-unit
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.8, and the product 0.24.36.

## Product Layer
- User stories:
  - US-001: As an MCP agent, I get an input error with no request for sticky text or a note the server would refuse.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0029, ADR-0079
- Integrations: the sticky routes

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The server check stays the authority.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (agent-mcp)
- Components:
  - agent-mcp: the text and note schemas keep `maxLength` 500 and add a check of 500 UTF-16 code units. The descriptions name the unit.
  - sync-server: the OpenAPI text for `StickyText` and `StickyNote` names the unit. No code change.
  - board-model and canvas-web keep their UTF-16 count. Stored-data rules do not change.
- Dependency order: agent-mcp, then docs.
- Data ownership: agent-mcp owns no stored data.
- Deployment: unchanged
- API versioning: none. Every text the server accepts still passes.

## Component Paths
- src/agent-mcp/
- src/sync-server/docs/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the MCP text and note schemas, their tests, and the docs that state the sticky limit
- Out: a change of the stored-data rule to code points
- Deferred: none

## Assumptions
- No agent relies on the server error for long emoji text. Impact if wrong: none, since both give an error.

## Risks
- The listed JSON schema still says `maxLength` 500 in code points: likelihood high, impact low. Mitigation: the description names UTF-16 units, and the tool refuses locally.

## Dependencies
- Upstream: ADR-0029, ADR-0079
- Downstream: MCP hosts that call `add_sticky` and `update_sticky`
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - sticky-length-unit | ravintio-implement | MCP schema change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 8:27 PM UTC

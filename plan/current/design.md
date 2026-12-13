# Design - 0000096-export-sticky-cap

## Feature
- Problem: an export of more than 10,000 stickies does not import again.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000095)
- Feature ID: 0000096-export-sticky-cap
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.6, and the product 0.24.51.

## Product Layer
- User stories:
  - US-001: As a facilitator, I import any export of a canvas, however many stickies it holds.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0012, ADR-0082
- Integrations: the import route, canvas-web import, and the MCP import tool

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged. The 5 MB file cap bounds parse work.
- Security: unchanged. The file cap still bounds each request.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (board-model)
- Components:
  - board-model: the canvas file parser drops the 10,000 sticky cap and keeps the 5 MB file cap.
- Dependency order: board-model, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none. Import accepts more files than before.

## Component Paths
- src/board-model/
- src/sync-server/
- src/agent-mcp/
- docs/
- README.md

## Scope
- In: the parser count cap, tests, the spec, and the docs that state the cap
- Out: a cap on how many stickies a canvas holds
- Deferred: none

## Assumptions
- A canvas export stays under 5 MB in normal use. Impact if wrong: that export still fails to import, with the size error.

## Risks
- A 5 MB file of tiny stickies writes about 40,000 stickies in one import: likelihood low, impact medium. Mitigation: import writes batches of 250, each under 1 MiB.

## Dependencies
- Upstream: ADR-0012, ADR-0082
- Downstream: sync-server import route, canvas-web import, agent-mcp import tool
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - export-sticky-cap | ravintio-implement | parser limit fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 12:43 AM UTC

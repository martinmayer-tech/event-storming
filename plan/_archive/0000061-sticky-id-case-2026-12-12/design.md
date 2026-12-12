# Design - 0000061-sticky-id-case

## Feature
- Problem: an imported upper-case sticky id answers 404 over REST and MCP, and a case variant imports as a duplicate.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000060)
- Feature ID: 0000061-sticky-id-case
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.1, sync-server 0.18.4, and the product 0.24.16.

## Product Layer
- User stories:
  - US-001: As a person who imports a canvas file, I get one sticky per id whatever its case.
  - US-002: As an agent, I can read, edit, and delete a sticky whose stored id holds upper case.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0024
- Integrations: the REST sticky routes, which the MCP tools call

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: one lower-case key set per import
- Security: unchanged. The UUID check still guards each id.
- Data privacy: unchanged
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (board-model and sync-server)
- Components:
  - board-model: `parseCanvasJson` lowercases each sticky id. Its duplicate check then catches case variants. `importCanvas` skips an id whose lower case the canvas holds in any case.
  - sync-server: `findSticky` compares in lower case. The update and delete routes pass the stored key on.
- Dependency order: board-model, sync-server, then docs.
- Data ownership: board-model owns the document shape. No stored key changes.
- Deployment: unchanged
- API versioning: none. The routes keep their shapes.

## Component Paths
- src/board-model/
- src/sync-server/
- docs/

## Scope
- In: `canvasJson.ts`, `canvasApi.ts`, their tests, and docs
- Out: rewriting stored upper-case keys, which would rename data
- Deferred: none

## Assumptions
- No two stored stickies differ only in case, apart from earlier imports. Impact if wrong: REST reaches the first match only.

## Risks
- A canvas holds two stickies that differ only in case: likelihood low, impact low. Mitigation: REST answers the first match, and the browser still reaches both.

## Dependencies
- Upstream: ADR-0024
- Downstream: agent-mcp, through REST
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - import-id-case | ravintio-implement | Parser change |
| REQ-002 - rest-id-case | ravintio-implement | Route change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 10:51 AM UTC

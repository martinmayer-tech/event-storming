# Design - 0000064-far-sticky-centre

## Feature
- Problem: a sticky past the view's pan reach cannot come to the centre, so the Pain points panel cannot show it.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000063)
- Feature ID: 0000064-far-sticky-centre
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.2, sync-server 0.18.5, agent-mcp 0.16.5, canvas-web 0.24.19, and the product 0.24.19.

## Product Layer
- User stories:
  - US-001: As a participant, every new or moved sticky stays where the view can centre it.
  - US-002: As an agent, I learn the coordinate range from the tool schema and get a clear refusal past it.
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0012, ADR-0024, ADR-0025
- Integrations: the REST sticky routes and the canvas file import

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: tighter. Inputs past the range fail with the existing errors.
- Data privacy: unchanged
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / React / Vitest / Playwright / GitHub Actions
- Build target: node (board-model, sync-server, agent-mcp) and browser (canvas-web)
- Components:
  - board-model: exports `MAX_COORDINATE`, 1e8. `addSticky`, `updateSticky`, the body parsers, and `parseCanvasJson` refuse a coordinate past it. The stored-document check keeps finite only, so older canvases keep syncing.
  - sync-server: no code change. The routes answer 400 `invalid-sticky` or `invalid-canvas-file` through the parsers. `openapi.yaml` states the range.
  - agent-mcp: `coordinateSchema` bounds x and y to the range.
  - canvas-web: a drag or nudge clamps the position into the range before the write.
- Dependency order: board-model, then sync-server, agent-mcp, and canvas-web, then docs.
- Data ownership: board-model owns the document shape. No stored data changes.
- Deployment: unchanged
- API versioning: none. The routes keep their shapes and error codes.

## Component Paths
- src/board-model/
- src/sync-server/
- src/agent-mcp/
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the coordinate bound on every input path, its tests, and docs
- Out: moving stickies that a canvas already holds past the range, which would change stored data
- Deferred: none

## Assumptions
- No real canvas holds a sticky past 1e8. Impact if wrong: that sticky stays out of reach until someone drags it closer.

## Risks
- A file that other tools wrote holds far coordinates: likelihood low, impact low. Mitigation: the import names the error.

## Dependencies
- Upstream: ADR-0012, ADR-0024, ADR-0025
- Downstream: every client of the sticky routes
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - coordinate-range | ravintio-implement | Model check change |
| REQ-002 - move-clamp | ravintio-implement | Page change |
| REQ-003 - mcp-coordinate-range | ravintio-implement | Schema change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 3:23 PM UTC

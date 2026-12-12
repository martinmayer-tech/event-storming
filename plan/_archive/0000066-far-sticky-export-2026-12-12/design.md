# Design - 0000066-far-sticky-export

## Feature
- Problem: an export of a canvas that holds an older far sticky fails its own import, so no sticky in the file imports.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000065)
- Feature ID: 0000066-far-sticky-export
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.3, and the product 0.24.21.

## Product Layer
- User stories:
  - US-001: As a participant, every canvas file I export imports again in full.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0012, ADR-0080
- Integrations: the page export, `GET /export`, and MCP `export_canvas`

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (board-model)
- Components:
  - board-model: `exportCanvas` clamps each coordinate into the range of ADR-0080. The document stays as it is.
- Dependency order: board-model, then docs.
- Data ownership: board-model owns the canvas file format. No stored data changes.
- Deployment: unchanged
- API versioning: none. The file format keeps version 2.

## Component Paths
- src/board-model/
- src/sync-server/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the export clamp, its tests, and docs
- Out: moving the stored far sticky, which would change stored data. Out: case-duplicate keys from before ADR-0077, which no current write path can create.
- Deferred: none

## Assumptions
- A far sticky that lands at the range edge after a round trip is better than a failed import. Impact if wrong: its position moves by the excess.

## Risks
- An agent compares export coordinates with `GET /stickies`: likelihood low, impact low. Mitigation: the docs state the clamp.

## Dependencies
- Upstream: ADR-0012, ADR-0080
- Downstream: every export caller
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - export-reimports | ravintio-implement | Model change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 4:10 PM UTC

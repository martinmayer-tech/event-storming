# Design - 0000002-eventstorming-stickies

## Feature
- Problem: the canvas has one plain sticky, so a team cannot draw an EventStorming map.
- Adoption mode: standard-iterative (signal: archive of 0000001 exists)
- Feature ID: 0000002-eventstorming-stickies
- Discovery: see `plan/current/discovery.md`
- Version: 0.2.0 (minor bump from 0.1.0)

## Product Layer
- User stories:
  - US-001: As a developer, I set the kind, text, and position of a sticky or delete it, so that every client holds one map
  - US-002: As a facilitator, I pick a sticky kind and read a legend, so that the map follows EventStorming notation
  - US-003: As a collaborator, I edit, drag, and delete stickies, so that the map changes as the discussion goes
  - US-004: As a facilitator, I see a collaborator's edit, move, and delete, so that we keep one map
- Acceptance criteria confirmed: 3
- Constraints: north-star stack. Colour is never the only cue for a kind.
- Integrations: none

## Architecture Layer
- Latency target: a change shows in a second client within 1 s (Playwright)
- Availability target: deferred - local runs only
- Scalability target: deferred - row 6
- Security: no auth until row 5. `board-model` rejects an unknown kind, text over 500 characters, and non-finite coordinates. Data class: internal.
- Data privacy: no regulated data
- Observability: standard defaults
- Cost boundary: not constrained

## Engineering Layer
- Stack:
  - Frontend: React 19 with Vite and PixiJS 8
  - Backend: Hocuspocus on Node.js 22
  - Database, ORM, IaC, and cloud: none
  - Compute: Docker Compose
  - CI: GitHub Actions
  - Build target: local
- Components:
  - `board-model`: adds sticky kinds and the update, move, and delete operations.
  - `canvas-web`: adds the palette, legend, drag, edit form, and delete.
- Data ownership: unchanged. `sync-server` owns canvas documents (ADR-0003).
- Deployment: unchanged
- API versioning: not applicable

## Component Paths
- src/board-model/
- src/canvas-web/
- src/sync-server/docs/
- src/e2e/
- docs/
- README.md
- product.yml

## Scope
- In: eight kinds, legend, edit, move, delete, two-client test
- Out: pan, zoom, phases, technology notes
- Deferred:
  - Full keyboard coverage and axe checks (row 11). Blocks the accessibility claim.

## Assumptions
- The DDD Crew legend matches eventstorming.com guidance - impact if wrong: colours change in a later row

## Risks
- Drag floods the document with updates: likelihood medium, impact medium. Mitigation: write once on drag end.
- PixiJS pointer events fail in headless CI: likelihood low, impact low. Mitigation: tests move stickies through the edit form.

## Dependencies
- Upstream: 0000001-walking-skeleton
- Downstream: rows 3, 10, and 11
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - sticky-kinds | ravintio-implement | Domain logic through the TDD loop |
| REQ-002 - palette-legend | ravintio-implement | Frontend component with tests |
| REQ-003 - edit-move-delete | ravintio-implement | Frontend component with tests |
| REQ-004 - shared-changes-e2e | ravintio-implement | Playwright two-client test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 09 Dec 2026 @ 02:49 AM UTC

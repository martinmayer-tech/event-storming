# Design - 0000056-import-status-announcement

## Feature
- Problem: the import status line appears together with its text, so screen readers miss each import result.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000055)
- Feature ID: 0000056-import-status-announcement
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.11, and the product 0.24.11.

## Product Layer
- User stories:
  - US-001: As a screen reader user, I hear the result of each import, so I know what the import added.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0012
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a container in Docker Compose)
- Components:
  - canvas-web: `CanvasJsonControls` holds a permanent `aria-live="polite"` region. A result adds the role `status` line inside it. The page keeps one role `status` element at rest, the connection line.
- Dependency order: the control change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: `CanvasJsonControls.tsx`, its tests, and docs
- Out: the alert line, which a role `alert` announces on insertion
- Deferred: none

## Assumptions
- None.

## Risks
- An empty live region adds space to the toolbar: likelihood low, impact low. Mitigation: an empty `div` with no padding has no height.

## Dependencies
- Upstream: ADR-0012 (canvas JSON import)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - import-status-in-tree | ravintio-implement | Control change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 09:19 AM UTC

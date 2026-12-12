# Design - 0000067-nudge-clamped-position

## Feature
- Problem: a nudge at the range edge announces a position the sticky never reaches. An older far sticky can jump against the key.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000066)
- Feature ID: 0000067-nudge-clamped-position
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.22, in step with the product 0.24.22.

## Product Layer
- User stories:
  - US-001: As a keyboard user, the live region reads where the sticky ends up after each nudge.
  - US-002: As a participant, a nudge or drag never moves a sticky against its direction, or on the axis I did not move.
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0025, ADR-0080
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / Playwright / GitHub Actions
- Build target: browser (canvas-web)
- Components:
  - canvas-web: a per-axis move target. An axis that the move leaves alone keeps its value. A clamp that would go against the move keeps the old value. `handleMove` writes only the axes that change and returns the result. The nudge announces it.
- Dependency order: canvas-web, then docs.
- Data ownership: board-model owns the document. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the move target, the announcement, their tests, and docs
- Out: moving stored far stickies on their own
- Deferred: none

## Assumptions
- An inward nudge on a far axis may jump to the range edge. Impact if wrong: a long jump in the key's direction.

## Risks
- A drag of a far sticky feels stuck outward: likelihood low, impact low. Mitigation: an inward drag brings it into range.

## Dependencies
- Upstream: ADR-0025, ADR-0080
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - nudge-announcement | ravintio-implement | Page change |
| REQ-002 - move-direction | ravintio-implement | Page change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 4:24 PM UTC

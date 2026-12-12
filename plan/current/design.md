# Design - 0000075-fractional-coordinate-save

## Feature
- Problem: the Edit form cannot save a sticky whose x or y holds a fraction. The browser blocks the submit on a step mismatch, so the person loses the text edit.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000074)
- Feature ID: 0000075-fractional-coordinate-save
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.24, and the product 0.24.30.

## Product Layer
- User stories:
  - US-001: As a facilitator, a sticky I dragged at any zoom saves from the Edit form.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0080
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
- Stack: TypeScript / React / Vitest / GitHub Actions
- Build target: web (canvas-web)
- Components:
  - canvas-web: the X and Y inputs set `step="any"`.
- Dependency order: canvas-web, then docs.
- Data ownership: canvas-web owns no stored data here.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the step on both inputs, its test, and docs
- Out: rounding drag commits, and the display of long fractions
- Deferred: none

## Assumptions
- No user relies on the step arrows moving by whole units from `min`. Impact if wrong: the arrows move by 1 from the current value instead.

## Risks
- `step="any"` lets a typed value skip a check: likelihood low, impact low. Mitigation: `parseCoordinate` still checks each value.

## Dependencies
- Upstream: ADR-0080
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - fractional-save | ravintio-implement | Client change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 6:47 PM UTC

# Design - 0000073-share-panel-refresh

## Feature
- Problem: a refused change in the Share panel leaves the old list on screen. A stale invite or token stays listed, and each retry fails the same way.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000072)
- Feature ID: 0000073-share-panel-refresh
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.23, and the product 0.24.28.

## Product Layer
- User stories:
  - US-001: As a canvas owner, the Share panel shows the server's lists after a refused change.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0061, ADR-0071
- Integrations: the share and agent token routes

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
  - canvas-web: both `change()` functions reload the list after a refused action, then show the refusal.
- Dependency order: canvas-web, then docs.
- Data ownership: canvas-web owns no stored data here.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the reload after a refused change, its tests, and docs
- Out: live updates of the lists while the panel stays open
- Deferred: none

## Assumptions
- One extra list request after a refusal costs little. Impact if wrong: one more request per refused click.

## Risks
- A failed reload hides the refusal text: likelihood low, impact low. Mitigation: the panel shows the refusal after the reload.

## Dependencies
- Upstream: ADR-0061, ADR-0071
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - refresh-after-refusal | ravintio-implement | Client change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 6:15 PM UTC

# Design - 0000097-web-display-name-code-points

## Feature
- Problem: the user menu cuts a name in UTF-16 units, so it can split an emoji and differ from the presence list.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000096)
- Feature ID: 0000097-web-display-name-code-points
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.30, and the product 0.24.52.

## Product Layer
- User stories:
  - US-001: As a signed-in person, I see my whole name in the user menu, as others see it in presence.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0079
- Integrations: the user menu

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vite / Vitest / GitHub Actions
- Build target: browser (canvas-web)
- Components:
  - canvas-web: `displayName` cuts at 64 code points.
- Dependency order: canvas-web, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/

## Scope
- In: the user menu name cut, a test, and the docs that name the unit
- Out: the server name rules, which already count code points
- Deferred: none

## Assumptions
- No test or page relies on the UTF-16 cut. Impact if wrong: a test sees a longer name.

## Risks
- A name of 64 emoji takes more room in the menu: likelihood low, impact low. Mitigation: the menu already holds 64 characters.

## Dependencies
- Upstream: ADR-0079
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - web-display-name-code-points | ravintio-implement | client text fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 12:58 AM UTC

# Design - 0000077-history-catch-up-upsert

## Feature
- Problem: the History catch-up keeps a known row as it was. When the server merged edits into that entry during an outage, the panel shows stale text and time.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000076)
- Feature ID: 0000077-history-catch-up-upsert
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.26, and the product 0.24.32.

## Product Layer
- User stories:
  - US-001: As a facilitator back from an outage, each History row shows the server's current text.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0070, ADR-0028
- Integrations: the history route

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
  - canvas-web: `catchUp` replaces each known row with the page's version, adds missed rows, and orders all rows by id, newest first.
- Dependency order: canvas-web, then docs.
- Data ownership: canvas-web owns no stored data here.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the catch-up merge, its tests, and docs
- Out: rows older than the newest page
- Deferred: none

## Assumptions
- The page holds the server's current version of each entry in it. Impact if wrong: none, since the page is the server's answer.

## Risks
- Id order moves a row that the old `at` sort placed elsewhere: likelihood low, impact low. Mitigation: the server and `appendPage` already use id order.

## Dependencies
- Upstream: ADR-0070
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - catch-up-upsert | ravintio-implement | Client change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 7:18 PM UTC

# Design - 0000079-history-catch-up-gap

## Feature
- Problem: after more than 50 changes in an outage, the History catch-up leaves a gap that no control can fill.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000078)
- Feature ID: 0000079-history-catch-up-gap
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.27, and the product 0.24.34.

## Product Layer
- User stories:
  - US-001: As a facilitator back from a long outage, I can reach every History entry from the outage.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0070, ADR-0093
- Integrations: the history route

## Architecture Layer
- Latency target: at most 4 history requests per catch-up
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / GitHub Actions
- Build target: browser (canvas-web)
- Components:
  - canvas-web: the catch-up pages back with `before` until a page reaches the newest shown row, for at most 4 pages.
  - If the pages reach it, the panel merges them as before.
  - Otherwise the panel replaces the older rows with the pages and sets the **Load older** cursor from the last page.
- Dependency order: canvas-web, then docs.
- Data ownership: canvas-web owns no stored data.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the History catch-up, its tests, and docs
- Out: Chat catch-up and server route changes
- Deferred: none

## Assumptions
- Rows that the replacement drops stay reachable through **Load older**. Impact if wrong: a person loads them again.

## Risks
- A very long outage costs several requests: likelihood low, impact low. Mitigation: at most 4 pages.

## Dependencies
- Upstream: ADR-0070, ADR-0093
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - catch-up-gap | ravintio-implement | Panel change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 7:54 PM UTC

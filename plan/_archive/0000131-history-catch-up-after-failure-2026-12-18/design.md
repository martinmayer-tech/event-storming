# Design - 0000131-history-catch-up-after-failure

## Feature
- Problem: after a failed first load, a catch-up shows rows under a stale alert. Load older stays hidden, so the person cannot page further.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000130)
- Feature ID: 0000131-history-catch-up-after-failure
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.34. The product 0.24.83.

## Product Layer
- User stories:
  - US-001: As a facilitator, I open History during a network fault, so that the panel recovers once the link returns.
- Acceptance criteria confirmed: 1. After a failed first load, a catch-up clears the alert and shows Load older.
- Constraints: ADR-0070 and ADR-0095 catch-up rules stay.
- Integrations: none

## Architecture Layer
- Latency target: none
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - canvas-web: `runCatchUp` sets the panel state to ready after it updates the rows.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/

## Scope
- In: the panel state after a catch-up, its test, and the docs
- Out: a retry button for a failed load
- Deferred: none

## Assumptions
- A catch-up that returns pages means history is available. Impact if wrong: none, a later failure still shows the alert on the next open.

## Risks
- A catch-up during the first load marks ready early: likelihood low, impact low. Mitigation: both paths set the same rows and the first load sets ready too.

## Dependencies
- Upstream: ADR-0070, ADR-0095
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - history-catch-up-after-failure | ravintio-implement | one module with unit tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 18 Dec 2026 @ 01:48 AM UTC

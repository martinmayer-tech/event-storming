# Design - 0000143-database-test-stability

## Feature
- Problem: some tests fail by chance, so a failure says little.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000143-database-test-stability
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.11, sync-server 0.18.35. The product 0.24.95.

## Product Layer
- User stories:
  - US-001: As a maintainer, I want a failed test to mean a real fault, so that I can trust the suite.
- Acceptance criteria confirmed: 2. A failed test points to a real fault, and stickies keep their creation order.
- Constraints: the sort rule and the canvas file stay the same.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - board-model: the creation time of a new sticky.
  - sync-server: test settings and helpers only.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/board-model/
- src/sync-server/
- docs/

## Scope
- In: the creation time of new stickies, and the waits of the sync server tests
- Out: The memory of the Docker VM, which the human sets
- Deferred: none

## Assumptions
- No process adds more than 10,000 stickies in one burst. Impact if wrong: Some stickies of that burst sort by id, as before.

## Risks
- A sticky gets a time slightly ahead of the clock: likelihood medium, impact low. Mitigation: The time runs at most 10 s ahead, and only during a burst
- Longer limits hide a slow server: likelihood low, impact medium. Mitigation: The latency tests keep their own limits

## Dependencies
- Upstream: ADR-0011
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - database-test-stability | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 03:54 a.m. UTC

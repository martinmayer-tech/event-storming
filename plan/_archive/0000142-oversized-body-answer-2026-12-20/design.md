# Design - 0000142-oversized-body-answer

## Feature
- Problem: a client that uploads too much can see a broken connection in place of the reason.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000142-oversized-body-answer
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.34. The product 0.24.94.

## Product Layer
- User stories:
  - US-001: As an agent author, I want a clear answer to an oversized upload, so that I can fix my request.
- Acceptance criteria confirmed: 2. A client that uploads too much always reads the 400 answer.
- Constraints: the answer and its status stay the same.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: a refused upload has a byte limit and a time limit
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - sync-server: the REST body readers and their refusal.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the refusal of a body over its cap, on every REST route
- Out: The WebSocket message caps, which close with 1009
- Deferred: none

## Assumptions
- A client that sends more than 32 MiB past a cap can lose the answer. Impact if wrong: That client sees a closed connection, as before.

## Risks
- A caller holds sockets open with slow uploads: likelihood low, impact low. Mitigation: The 5 s limit, and a refusal comes only after the access check
- The read loop change leaves a listener behind: likelihood low, impact low. Mitigation: Tests check the listeners and run every body test

## Dependencies
- Upstream: ADR-0021
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - oversized-body-answer | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 03:20 a.m. UTC

# Design - 0000133-rest-access-recheck

## Feature
- Problem: a REST write that waits on its body still lands after the owner removes the caller or lowers their role.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000133-rest-access-recheck
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.30. The product 0.24.85.

## Product Layer
- User stories:
  - US-001: As an owner, I remove a person or revoke a token, so that no write of theirs lands afterwards.
- Acceptance criteria confirmed: 3. A REST write lands only if the caller still has access after the body arrives.
- Constraints: a write keeps its answers and its 200 ms p95.
- Integrations: none

## Architecture Layer
- Latency target: REST write to Yjs client p95 below 200 ms, as before
- Availability target: unchanged
- Scalability target: unchanged
- Security: closes the gap between the access check and the write
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - sync-server: the canvas routes check the caller and role again after the body, and once the direct connection is open.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the second access check on every canvas route that reads a body or writes the document, its tests, and the docs
- Out: The owner routes in `api.ts`, because ownership never moves
- Deferred: none

## Assumptions
- The second check costs at most three short store reads. Impact if wrong: Write latency rises. The p95 test shows it.

## Risks
- An await slips in between the check and the change: likelihood low, impact medium. Mitigation: The check is the last await before the change, and a comment says so
- The extra reads slow each write: likelihood low, impact low. Mitigation: The p95 test keeps its 200 ms limit

## Dependencies
- Upstream: ADR-0019, ADR-0020, ADR-0021
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - rest-access-recheck | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 19 Dec 2026 @ 07:49 p.m. UTC

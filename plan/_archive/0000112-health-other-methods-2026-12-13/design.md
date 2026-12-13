# Design - 0000112-health-other-methods

## Feature
- Problem: `/health` answers POST, HEAD, and OPTIONS with 200 `text/plain` from the Hocuspocus default, not 404 `not-found` as the spec states.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000111)
- Feature ID: 0000112-health-other-methods
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.25, and the product 0.24.67.

## Product Layer
- User stories:
  - US-001: As an operator, I get the documented 404 `not-found` JSON for any method on `/health` other than GET.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0015, ADR-0021
- Integrations: the sync server HTTP handlers

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: the health handler answers any other method on `/health` with 404 `{"error":"not-found"}`.
  - docs: the sync-server contract and the API index state the answer.
- Dependency order: the test, then the handler, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the health handler, its test, and the docs
- Out: unknown paths outside `/api`, which keep the Hocuspocus default answer
- Deferred: none

## Assumptions
- No health probe sends HEAD or OPTIONS to `/health`. Impact if wrong: that probe sees 404.

## Risks
- A load balancer could probe with HEAD: likelihood low, impact medium. Mitigation: the contract names GET as the only method.

## Dependencies
- Upstream: ADR-0015, ADR-0021
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - health-other-methods | ravintio-implement | handler fix with a test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 01:07 PM UTC

# Design - 0000130-events-stop-late-upgrade

## Feature
- Problem: an event stream admitted while the server stops stays open, and `stop()` never resolves, so a graceful shutdown hangs.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000129)
- Feature ID: 0000130-events-stop-late-upgrade
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.29. The product 0.24.82.

## Product Layer
- User stories:
  - US-001: As an operator, I stop the sync server, so that the stop ends even when an event stream upgrade is in flight.
- Acceptance criteria confirmed: 1. The server refuses a late admission during stop, and `stop()` resolves.
- Constraints: open streams still close with 1001 on stop.
- Integrations: none

## Architecture Layer
- Latency target: none
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. A refused socket gets no snapshot.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - sync-server: `handleUpgrade` checks `stopped` again after the `admit` await and destroys the socket.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the late admission check in `events.ts`, its test, and the docs
- Out: Hocuspocus document connections during stop
- Deferred: none

## Assumptions
- `ws` refuses upgrades once `server.close()` runs. Impact if wrong: none, the new check covers it.

## Risks
- A stop between the check and `handleUpgrade` in one tick: likelihood low, impact low. Mitigation: both run in one synchronous step.

## Dependencies
- Upstream: ADR-0021
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - events-stop-late-upgrade | ravintio-implement | one module with unit tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 18 Dec 2026 @ 01:32 AM UTC

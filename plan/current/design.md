# Design - 0000049-event-stream-expiry-test

## Feature
- Problem: the event stream expiry test signs a token with 0 to 1,000 ms of life. Near the end of a clock second, the token expires before the stream opens.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000048)
- Feature ID: 0000049-event-stream-expiry-test
- Discovery: see `plan/current/discovery.md`
- Version: sync-server 0.18.4 (patch, a test fix). The product stays at 0.24.5 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As a maintainer, I trust a failed expiry test to mean a server fault, so CI failures stay meaningful.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0016
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: the test still proves that an expired token closes the stream with 4401
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Vitest / GitHub Actions
- Build target: docker (sync-server ships as a container in Docker Compose)
- Components:
  - sync-server tests: the expiry test waits until 900 ms into a clock second, then signs a 2-second token. Every run meets the worst case with at least 1 s left.
- Dependency order: the test change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the expiry test in `events.test.ts`, and docs
- Out: server code, and the other short-token tests, which keep at least 1 s
- Deferred: none

## Assumptions
- A stream opens within 1 s on a CI runner. Impact if wrong: the test fails as before, but only under real overload.

## Risks
- The test takes up to 3 s: likelihood high, impact low. Mitigation: the Vitest timeout stays at 5 s.

## Dependencies
- Upstream: row 0000007 (agent API and event stream)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - event-stream-expiry-test | ravintio-implement | Test change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 07:03 AM UTC

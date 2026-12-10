# Design - 0000016-offline-viewer-flake

## Feature
- Problem: End-to-end tests fail on main, because the offline viewer test cuts the link before the local copy holds its data.
- Adoption mode: standard-iterative (signal: archive of 0000007 exists)
- Feature ID: 0000016-offline-viewer-flake
- Discovery: see `plan/current/discovery.md`
- Version: 0.7.0 (no bump, browser tests only)

## Product Layer
- User stories:
  - US-001: As a maintainer, I get an offline browser test that waits for the local copy. Main then passes on a slow runner.
- Acceptance criteria confirmed: 1
- Constraints: ADR-0016, ADR-0017
- Integrations: none

## Architecture Layer
- Latency target: not applicable
- Availability target: not applicable
- Scalability target: not applicable
- Security: no change
- Data privacy: no regulated data
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Playwright
- Components: `e2e` reads the local copy in IndexedDB before it cuts the link
- Data ownership: `canvas-web` owns the local copy. The test only reads it.
- Deployment: none
- API versioning: not applicable

## Component Paths
- src/e2e/tests/
- src/e2e/docs/

## Scope
- In: a helper that reads the stored role and update count, used by the offline tests before each cut
- Out: changes to canvas-web or the local store
- Deferred: none

## Assumptions
- The copy keeps the role under the `role` key in the y-indexeddb `custom` store - impact if wrong: the test times out

## Risks
- The helper reads y-indexeddb internals: likelihood low, impact low. Mitigation: a version change fails the test at once, not at random.

## Dependencies
- Upstream: PR #8
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - offline-copy-wait | ravintio-implement | Browser test change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 04:03 AM UTC

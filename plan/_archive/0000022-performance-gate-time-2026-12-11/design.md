# Design - 0000022-performance-gate-time

## Feature
- Problem: the Performance gate job takes about 7 minutes per PR since the same-runner comparison.
- Adoption mode: standard-iterative (signal: archive of 0000021 exists)
- Feature ID: 0000022-performance-gate-time
- Discovery: see `plan/current/discovery.md`
- Version: 0.13.1 (no product change)

## Product Layer
- User stories:
  - US-001: As the agent, I wait less for the Performance gate on each PR, so that features merge sooner.
- Acceptance criteria confirmed: 3
  - AC-1: with a base build, the frame-time test runs 5 head and 5 base scenarios in ABBA order.
  - AC-2: sync latency keeps 9 rounds of 20 samples. If the base fails, the head side tops up to 9 scenario runs.
  - AC-3: the Performance gate job on the PR takes under 5 minutes.
- Constraints: ADR-0009, ADR-0027
- Integrations: GitHub Actions

## Architecture Layer
- Latency target: not applicable
- Availability target: not applicable
- Scalability target: not applicable
- Security: no change. The job keeps `persist-credentials: false`.
- Data privacy: no regulated data
- Observability: the report prints the run count per side
- Cost boundary: about 2.5 fewer runner minutes per PR

## Engineering Layer
- Stack: TypeScript, Playwright, GitHub Actions
- Components: `e2e` perf suite
- Data ownership: no change
- Deployment: no change
- API versioning: not applicable

## Component Paths
- src/e2e/
- .github/workflows/
- docs/

## Scope
- In: the paired run count, the sync sampling loop, the head top-up, the Keycloak start order, and the e2e docs
- Out: the scenario steps, the 10% tolerance, the stored baseline
- Deferred: none

## Assumptions
- Run noise stays near ±6%. Impact if wrong: the paired ratio could cross 10% by chance. The stored condition still has to fail too.

## Risks
- A 5-run median is noisier than a 9-run median: likelihood medium, impact low. The ratio noise rises from about 2.7% to 3.5%, against a 10% tolerance.

## Dependencies
- Upstream: PR #20
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - paired-run-count | ravintio-implement | Pure planning functions with unit tests, then the test file and workflow |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 11 Dec 2026 @ 03:18 AM UTC

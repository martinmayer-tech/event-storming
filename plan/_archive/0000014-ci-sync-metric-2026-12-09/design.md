# Design - 0000014-ci-sync-metric

## Feature
- Problem: the Performance gate fails on main, because the sync latency metric follows runner CPU load.
- Adoption mode: standard-iterative (signal: archive of 0000003 exists)
- Feature ID: 0000014-ci-sync-metric
- Discovery: see `plan/current/discovery.md`
- Version: 0.3.0 (no bump, test harness only)

## Product Layer
- User stories:
  - US-001: As a maintainer, I get a sync latency metric that measures the sync path, so that the gate does not fail on runner load
- Acceptance criteria confirmed: 1
- Constraints: ADR-0009, ADR-0010
- Integrations: none

## Architecture Layer
- Latency target: not applicable
- Availability target: not applicable
- Scalability target: not applicable
- Security: no change
- Data privacy: no regulated data
- Observability: the suite keeps the per-run values in the CI log
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Playwright, Hocuspocus provider, GitHub Actions
- Components: `e2e` measures sync latency between two Node clients
- Data ownership: `e2e` owns the baseline (ADR-0009). Stickies change only through the `board-model` API.
- Deployment: none
- API versioning: not applicable

## Component Paths
- src/e2e/perf/
- src/e2e/docs/
- docs/

## Scope
- In: Node clients for the sync metric, a new CI baseline, and ADR-0010
- Out: changes to the frame time metric or the gate rule
- Deferred: injected delay per hop (feature 0000006)

## Assumptions
- Node clients on localhost keep the sync spread inside the 1 ms floor - impact if wrong: the floor needs review

## Risks
- The metric no longer covers the browser render path: likelihood high, impact low. Mitigation: `frameTimeMs` covers rendering.

## Dependencies
- Upstream: PR #3
- Downstream: feature 0000006 adds delay to the same clients
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - node-sync-metric | ravintio-implement | Test harness change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 09 Dec 2026 @ 04:48 AM UTC

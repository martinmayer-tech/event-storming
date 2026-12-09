# Design - 0000003-infinite-canvas (CI fix)

## Feature
- Problem: the "Performance gate" job fails on PR #3, because its baseline came from a faster machine than the GitHub runner.
- Adoption mode: standard-iterative (signal: archive of 0000003 exists)
- Feature ID: 0000003-infinite-canvas
- Discovery: see `plan/current/discovery.md`
- Version: 0.3.0 (no bump, baseline and log output only)

## Product Layer
- User stories:
  - US-006: As a maintainer, I get a gate baseline from the CI runner, so that the gate compares like with like
- Acceptance criteria confirmed: 1
- Constraints: ADR-0009
- Integrations: none

## Architecture Layer
- Latency target: not applicable
- Availability target: not applicable
- Scalability target: not applicable
- Security: no change
- Data privacy: no regulated data
- Observability: the suite prints the per-run frame time and sync latency
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Playwright, GitHub Actions
- Components: `e2e` changes its baseline file and its log output
- Data ownership: `e2e` owns the baseline (ADR-0009)
- Deployment: none
- API versioning: not applicable

## Component Paths
- src/e2e/perf/
- src/e2e/docs/
- docs/

## Scope
- In: the CI-recorded baseline, and per-run values in the CI log
- Out: changes to the metric or the gate rule
- Deferred: none

## Assumptions
- One CI run gives a baseline close to later runs - impact if wrong: the gate needs a wider window or more runs

## Risks
- Runner noise on GitHub Actions exceeds 10%: likelihood medium, impact medium. Mitigation: the per-run values show it in the next run.

## Dependencies
- Upstream: PR #3
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-006 - ci-baseline | ravintio-implement | Baseline data and log output |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 09 Dec 2026 @ 04:32 AM UTC

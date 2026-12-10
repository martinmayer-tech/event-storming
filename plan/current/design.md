# Design - 0000015-same-runner-frame-time-gate

## Feature
- Problem: the Performance gate fails a good build when the runner is slow, because it compares one runner with a stored value from another.
- Adoption mode: standard-iterative (signal: archive of 0000011 exists)
- Feature ID: 0000015-same-runner-frame-time-gate
- Discovery: see `plan/current/discovery.md`
- Version: 0.11.0 (no bump, CI and e2e suite only)

## Product Layer
- User stories:
  - US-001: As a maintainer, I get a same-runner frame-time gate, so that a slow runner passes a good build.
- Acceptance criteria confirmed: 3
  - AC-1: the paired gate fails only when the head median exceeds 110% of the base median and the stored-baseline check also fails. Unit tests cover the edges.
  - AC-2: the CI report shows the base median, the head median, and the paired ratio.
  - AC-3: with no base build, `pnpm perf:ci` runs the stored-baseline gate as before.
- Constraints: ADR-0009, north-star quality bar "Performance in the cloud"
- Integrations: none

## Architecture Layer
- Latency target: not applicable
- Availability target: not applicable
- Scalability target: the Performance gate job stays under 15 minutes
- Security: no app change. The base checkout uses `persist-credentials: false`. The test realm gains one local redirect origin.
- Data privacy: no regulated data
- Observability: the CI report and log print per-run head and base values
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Playwright, Vitest, GitHub Actions
- Components: `e2e` runs the paired scenario and the gate
- Data ownership: `e2e` owns the perf report and the stored baseline
- Deployment: CI checks out the base commit to `.perf-base`. It serves the base sync server on port 1241 and the base app on port 5181.
- API versioning: not applicable

## Component Paths
- src/e2e/
- .github/workflows/
- deploy/keycloak/
- docs/
- .gitignore
- eslint.config.js

## Scope
- In:
  - paired frame-time runs in CI and the paired gate
  - report fields and the CI base checkout
  - the test realm redirect and an ADR
- Out: sync latency pairing, changes to canvas-web or sync-server
- Deferred: none

## Assumptions
- The head test code can drive the base app. The perf hooks have not changed since 0000003. Impact if wrong: the gate falls back to the stored baseline and the report says why.
- Interleaved runs share runner load - impact if wrong: the paired ratio keeps some noise

## Risks
- Job time grows by about 3 minutes: likelihood high, impact low.
- A PR that changes the perf hooks breaks the base run: likelihood low, impact low. The gate falls back to the stored baseline and the report names the reason.

## Dependencies
- Upstream: PR #14
- Downstream: rows 0000018 and 0000019 merge through this gate
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - paired-frame-gate | ravintio-implement | Pure gate logic with unit tests |
| REQ-002 - paired-ci-run | ravintio-implement | Playwright config and CI workflow change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 09:45 PM UTC

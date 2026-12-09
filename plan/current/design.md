# Design - 0000001-walking-skeleton (CI fix)

## Feature
- Problem: the `pack-tests` CI job fails on PR #1, because 3 pack tests read files from the pack's source repo.
- Adoption mode: standard-iterative (signal: archive of 0000001 exists)
- Feature ID: 0000001-walking-skeleton
- Discovery: see `plan/current/discovery.md`
- Version: 0.1.0 (no bump, CI config only)

## Product Layer
- User stories:
  - US-006: As a developer, I get a green CI run when a PR does not change the pack, so that main stays green
- Acceptance criteria confirmed: 1
- Constraints: the human chose option (a)
- Integrations: none

## Architecture Layer
- Latency target: not applicable
- Availability target: not applicable
- Scalability target: not applicable
- Security: no change. The job keeps read-only permissions.
- Data privacy: no regulated data
- Observability: the job prints why it skips the pack suite
- Cost boundary: not constrained

## Engineering Layer
- Stack: GitHub Actions
- Components: none changed
- Data ownership: none changed
- Deployment: none
- API versioning: not applicable

## Component Paths
- .github/workflows/
- docs/

## Scope
- In: a path check on the `pack-tests` job in `.github/workflows/ravintio.yml`
- Out: changes to pack test files
- Deferred: none

## Assumptions
- `git diff origin/{base}...HEAD` lists pack changes with `fetch-depth: 0` - impact if wrong: the suite never runs

## Risks
- A pack change skips the suite by mistake: likelihood low, impact medium. Mitigation: the job prints its decision.

## Dependencies
- Upstream: PR #1
- Downstream: none
- Approved dependencies: none

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-006 - pack-tests path check | ravintio-implement | One config file |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 09 Dec 2026 @ 02:44 AM UTC

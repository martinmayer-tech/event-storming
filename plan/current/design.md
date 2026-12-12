# Design - 0000048-sync-server-config-manifest

## Feature
- Problem: the sync-server manifest names none of the environment variables that the code reads. Operators must read the code or the interface contract to find each setting.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000047)
- Feature ID: 0000048-sync-server-config-manifest
- Discovery: see `plan/current/discovery.md`
- Version: sync-server 0.18.3 (patch, docs and a test). The product stays at 0.24.5 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an operator, I find every sync-server setting in its manifest, so I configure a deployment without reading the code.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0015, ADR-0036
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: the manifest names `TURN_SECRET` and never holds a value
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Vitest / GitHub Actions
- Build target: docker (sync-server ships as a container in Docker Compose)
- Components:
  - sync-server: the manifest gains an `Environment` contract input that names all 9 variables, with defaults and rules.
  - sync-server: a test reads every variable name from `src/` and checks the manifest input and the interface contract table against it.
- Dependency order: the test, then the manifest and docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the manifest input, the guard test, the TURN reader fix in the interface contract, and docs
- Out: new settings, and any change to how the server reads them
- Deferred: none

## Assumptions
- Every read of a variable in `src/` takes the form `env.NAME`. Impact if wrong: the test misses a read in another form.

## Risks
- A later read through `env["NAME"]` escapes the guard: likelihood low, impact low. Mitigation: the test also matches the bracket form.

## Dependencies
- Upstream: row 0000001 (walking skeleton)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - sync-server-config-manifest | ravintio-implement | Manifest, test, and docs |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 06:47 AM UTC

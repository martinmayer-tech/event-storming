# Design - 0000128-clean-clone-baseline-install

## Feature
- Problem: the P0 baseline runs in a clean clone with no `node_modules`, so the suite fails and each run falls back to the working tree.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000127)
- Feature ID: 0000128-clean-clone-baseline-install
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.11. The product 0.24.80.

## Product Layer
- User stories:
  - US-001: As the agent, I run the baseline in a clean clone, so that it measures committed files only.
- Acceptance criteria confirmed: 2. `baselineCommand` installs with the frozen lockfile before `pnpm test`. The clean-clone run exits 0.
- Constraints: the install matches the CI step `pnpm install --frozen-lockfile`.
- Integrations: none

## Architecture Layer
- Latency target: none
- Availability target: unchanged
- Scalability target: unchanged
- Security: the frozen lockfile pins each package. No new dependency.
- Data privacy: unchanged
- Observability: the baseline output holds the install log.
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest / pnpm
- Build target: repo config
- Components:
  - e2e: `repo/baseline-command.test.ts` checks that `product.yml` installs before it tests.
- Dependency order: the test, then the `product.yml` change, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- product.yml
- src/e2e/
- docs/

## Scope
- In: `baselineCommand`, its repo test, and the docs
- Out: changes to `clean-clone-test.mjs` in the pack
- Deferred: none

## Assumptions
- The pnpm store holds the locked packages, so the install needs little network. Impact if wrong: the install takes longer.

## Risks
- The install fails offline: likelihood low, impact low. Mitigation: the build log notes it and the run falls back to the working tree.

## Dependencies
- Upstream: CI install step in `.github/workflows/ci.yml`
- Downstream: every later P0 baseline
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - clean-clone-baseline-install | ravintio-implement | one config value with a repo test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 18 Dec 2026 @ 12:52 AM UTC

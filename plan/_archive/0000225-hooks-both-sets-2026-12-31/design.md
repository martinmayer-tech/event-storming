# Design - 0000225-hooks-both-sets

## Feature
- Problem: the pack setup points `core.hooksPath` at the pack hooks, so the secret scan hooks of ADR-0224 stop running for the developer.
- Adoption mode: standard-iterative
- Track: light
- Feature ID: 0000225-hooks-both-sets
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories:
  - US-001: As a developer, I want each commit and push to run the secret scan and the pack hooks, so that neither check drops out.
  - US-002: As a developer, I want a later pack setup run to keep both sets, so that I don't have to fix the hooks again.
- Acceptance criteria confirmed: 5
- Constraints: no edit to the pack, and no edit to `.claude/settings.json`.
- Integrations: none

## Architecture Layer
- Latency target: not constrained
- Availability target: not applicable
- Scalability target: not applicable
- Security: the secret scan runs first and still blocks. No auth change. No data.
- Data privacy: no regulated data
- Observability: standard defaults
- Cost boundary: not constrained

## Engineering Layer
- Stack: Bash Git hooks, Vitest repository tests
- Components: `e2e` owns the repository tests. `.githooks/` holds the hooks.
- Data ownership: none
- Deployment: none
- API versioning: not applicable

## Component Paths
- .githooks/
- src/e2e/
- package.json
- README.md

## Scope
- In: `run-pack-hook.sh`, the three hooks that call the pack, `install.sh` with a worktree value, the prepare script, the hook tests, and the README.
- Out: the pack, and `.claude/settings.json`.
- Deferred: a doctor that accepts a hooks path that calls the pack hooks. That is an upstream ask, and the doctor flags the path until then.

## Assumptions
- Git 2.20 or later reads `extensions.worktreeConfig` - impact if wrong: a later setup run turns the secret scan off again.

## Risks
- The doctor keeps flagging `core.hooksPath`. Likelihood high, impact low.
- A linked worktree reads `.git/config` and gets the pack hooks only. Likelihood low, impact low.

## Dependencies
- Upstream: none
- Downstream: none
- Approved dependencies: none

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - both-sets-run | ravintio-orchestrator (light run) | small hook change |
| REQ-002 - setup-keeps-hooks | ravintio-orchestrator (light run) | small config change |

## Repo Instructions
None

## Confirmation

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 31 Dec 2026 @ 08:15 AM UTC

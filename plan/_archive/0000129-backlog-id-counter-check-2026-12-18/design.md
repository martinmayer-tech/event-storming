# Design - 0000129-backlog-id-counter-check

## Feature
- Problem: a counter below the ids in use hands out spent ids, so two features or entries can share one id.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000128)
- Feature ID: 0000129-backlog-id-counter-check
- Discovery: see `plan/current/discovery.md`
- Version: patch. ravintio-north-star 0.18.2. The product 0.24.81.

## Product Layer
- User stories:
  - US-001: As the agent, I reserve an id, so that it never repeats an id in use.
- Acceptance criteria confirmed: 2. A counter at or below the highest id in use reserves from that id plus one and says so on stderr. A counter above it reserves as before.
- Constraints: `--init-only` leaves an existing counter alone.
- Integrations: none

## Architecture Layer
- Latency target: none
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The script reads names under `plan/` only.
- Data privacy: unchanged
- Observability: one stderr line when the script raises the counter
- Cost boundary: none

## Engineering Layer
- Stack: Node.js / node:test
- Build target: pack script
- Components:
  - ravintio-north-star: `reserve-id.mjs` raises a low counter to the highest id in use plus one. It also reads the ids in `plan/roadmap.md` rows.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: the counter file belongs to the pack.
- Deployment: unchanged
- API versioning: none

## Component Paths
- ravintio-north-star/
- docs/

## Scope
- In: the floor check in `reserve()`, roadmap row ids, tests, and docs
- Out: a CI check of the counter
- Deferred: none

## Assumptions
- Every id in use appears in a plan folder name or a roadmap row. Impact if wrong: an id elsewhere can repeat.

## Risks
- A large id in a stray name raises the counter far: likelihood low, impact low. Mitigation: ids only grow, so no id repeats.

## Dependencies
- Upstream: none
- Downstream: every reservation
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - backlog-id-counter-check | ravintio-implement | one script with node:test tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 18 Dec 2026 @ 01:11 AM UTC

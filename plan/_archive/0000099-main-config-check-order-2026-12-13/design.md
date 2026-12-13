# Design - 0000099-main-config-check-order

## Feature
- Problem: the sync server checks TURN settings before `DATABASE_URL`, against the order its contract states.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000098)
- Feature ID: 0000099-main-config-check-order
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.22, and the product 0.24.54.

## Product Layer
- User stories:
  - US-001: As an operator, I see the start-up failure the contract names first, so I fix settings in the documented order.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0036
- Integrations: start-up

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The TURN reason never holds the secret.
- Data privacy: unchanged
- Observability: the first failure line follows the contract order.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: `main.ts` checks `DATABASE_URL` before the TURN settings.
- Dependency order: sync-server, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the check order, a test, and the docs that name it
- Out: the checks themselves, which stay as they are
- Deferred: none

## Assumptions
- No deploy script relies on the TURN check coming first. Impact if wrong: a script reads a different first failure.

## Risks
- A start with both faults now reports storage first: likelihood low, impact low. Mitigation: the contract already states this order.

## Dependencies
- Upstream: ADR-0036
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - main-config-check-order | ravintio-implement | start-up order fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 01:29 AM UTC

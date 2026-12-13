# Design - 0000118-presence-refused-call

## Feature
- Problem: a canvas route call that the server refuses with 403 keeps the caller present for 60 s.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000117)
- Feature ID: 0000118-presence-refused-call
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.28, and the product 0.24.73.

## Product Layer
- User stories:
  - US-001: As a canvas member, I see an actor in presence only after the server accepted its call.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0023, ADR-0114
- Integrations: the canvas API dispatch and the presence registry

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: the dispatch runs the viewer `read-only` check and the person-only route check before `onCall`. A call refused with 403 marks no presence.
  - docs: the sync-server contract and the living docs state the rule.
- Dependency order: the test, then the dispatch, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the dispatch order, its test, and the docs
- Out: calls that pass every 403 check but fail later with 400 or 429. The caller holds a role and acted on the canvas.
- Deferred: none

## Assumptions
- No client relies on a refused call for presence. Impact if wrong: that client shows present only after an accepted call.

## Risks
- A moved check changes a refusal code: likelihood low, impact medium. Mitigation: the existing route tests cover each code.

## Dependencies
- Upstream: ADR-0023, ADR-0114
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - presence-refused-call | ravintio-implement | dispatch order fix with a test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 11:18 PM UTC

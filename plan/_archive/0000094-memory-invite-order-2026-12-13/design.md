# Design - 0000094-memory-invite-order

## Feature
- Problem: the memory store lists a re-invited email in its first place, while PostgreSQL lists it last.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000093)
- Feature ID: 0000094-memory-invite-order
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.20, and the product 0.24.49.

## Product Layer
- User stories:
  - US-001: As an owner, I see invites in the same order whichever store runs.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0084, ADR-0099
- Integrations: the members route and the Share panel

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
  - sync-server: the memory access store moves a re-invite to the end of its list.
- Dependency order: sync-server, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the memory re-invite order, a contract test for both stores, and the docs that state the order
- Out: the PostgreSQL store, which already orders by invite time
- Deferred: none

## Assumptions
- No client relies on the memory order. Impact if wrong: a test or panel sees a re-invite move to the end.

## Risks
- Two invites in the same millisecond order by email in PostgreSQL but by call order in memory: likelihood low, impact low. Mitigation: none needed for a display order.

## Dependencies
- Upstream: ADR-0084, ADR-0099
- Downstream: canvas-web Share panel
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - memory-invite-order | ravintio-implement | store parity fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 12:08 AM UTC

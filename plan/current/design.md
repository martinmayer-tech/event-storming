# Design - 0000134-awareness-message-limits

## Feature
- Problem: any member can make the server store and relay large or forged awareness state to every connection on a canvas.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000134-awareness-message-limits
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.31. The product 0.24.86.

## Product Layer
- User stories:
  - US-001: As a facilitator, I want one member's client to stay harmless, so that it cannot flood or disturb the others.
- Acceptance criteria confirmed: 3. The server relays only the small heartbeat state, at a limited rate per connection.
- Constraints: the echo that keeps an idle link open stays (ADR-0016).
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: bounds what each connection can store and broadcast
- Data privacy: unchanged
- Observability: one `awareness-dropped` line for each flood
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - sync-server: a `beforeHandleAwareness` hook rewrites each awareness update before Hocuspocus applies it.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the awareness hook, its tests, and the docs
- Out: The cost to decode one large message, which the 16 MiB cap bounds for every message type
- Deferred: none

## Assumptions
- No client needs an awareness field other than `heartbeat`. Impact if wrong: That field stops reaching peers. The repository holds no reader of one.

## Risks
- The hook drops a real heartbeat, and the link reconnects: likelihood low, impact medium. Mitigation: The limit allows 20 updates in 10 s against the 3 to 4 a client sends, and a test checks a reconnect with the same client id
- A Hocuspocus upgrade changes the hook: likelihood low, impact medium. Mitigation: The lockfile pins Hocuspocus, and integration tests cover the hook

## Dependencies
- Upstream: ADR-0016, ADR-0023
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - awareness-message-limits | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 19 Dec 2026 @ 08:14 p.m. UTC

# Design - 0000040-chat-store-pruning

## Feature
- Problem: the in-memory chat store never drops a canvas or a sender. A long-running server grows with every canvas that ever chatted.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000039)
- Feature ID: 0000040-chat-store-pruning
- Discovery: see `plan/current/discovery.md`
- Version: sync-server 0.18.2 (patch). The product stays 0.24.0 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an operator, I see the chat store shrink once messages expire. A long-running server then keeps steady memory.
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands the story.
- Constraints: ADR-0035, ADR-0049
- Integrations: none

## Architecture Layer
- Latency target: one sweep over all canvases at most once a minute
- Availability target: unchanged
- Scalability target: memory falls back to zero canvases 24 h after the last message
- Security: unchanged
- Data privacy: expired messages leave memory at the next sweep
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js / Vitest / GitHub Actions
- Build target: docker (the sync server runs in Docker Compose)
- Components:
  - sync-server: the chat store uses `createRateLimiter` for the send limit, with one key per canvas and actor.
  - sync-server: at most once a minute, an `add` or a `list` sweeps every canvas. It prunes messages past 24 h and drops a canvas with none left.
  - sync-server: a store-wide sequence floor keeps the highest dropped `lastSeq`. A new entry starts there, so a reader's cursor stays below new messages.
  - sync-server: the store reports its canvas and sender counts for tests.
- Dependency order: the store, then docs.
- Data ownership: sync-server owns chat. No schema change.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/
- product.yml

## Scope
- In: the sweep, the shared limiter, the sequence floor, and docs. The run also raises the decisions index word limit (ADR-0055).
- Out: a timer that sweeps an idle server, and a change to the caps
- Deferred: none

## Assumptions
- A server with no chat calls needs no sweep, because its memory does not grow. Impact if wrong: expired messages stay in memory until the next call.

## Risks
- A sweep over many canvases delays one request: likelihood low, impact low. Mitigation: the sweep runs once a minute and visits each canvas once.

## Dependencies
- Upstream: rows 0000024 (proximity chat) and 0000035 (rate limiter)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - chat-store-pruning | ravintio-implement | Store change and its tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 04:33 AM UTC

# Design - 0000071-offline-diff-sync

## Feature
- Problem: an offline diff over 1 MiB closes with 1009 on every reconnect. The page loops in reconnecting, and its offline work never reaches the server.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000070)
- Feature ID: 0000071-offline-diff-sync
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.10, and the product 0.24.26.

## Product Layer
- User stories:
  - US-001: As a facilitator, my offline import reaches the server when the link returns.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0012, ADR-0016, ADR-0017, ADR-0021
- Integrations: the Yjs WebSocket

## Architecture Layer
- Latency target: unchanged
- Availability target: better. An offline diff up to 16 MiB syncs on reconnect.
- Scalability target: one inbound frame per connection may hold up to 16 MiB in memory.
- Security: the cap still bounds each frame. Hocuspocus still bounds the queue before sign-in at 5 MiB.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: `MAX_MESSAGE_BYTES` for the Yjs socket rises from 1 MiB to 16 MiB. The event stream keeps 1 MiB.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns canvas documents. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the Yjs socket cap, its tests, and docs
- Out: an offline diff over 16 MiB. It still closes with 1009.
- Deferred: none

## Assumptions
- A canvas a person builds offline stays under 16 MiB of Yjs updates. Impact if wrong: that diff still loops.

## Risks
- Many unauthenticated sockets each send a 16 MiB frame: likelihood low, impact medium. Mitigation: the origin check and the per-frame cap. The ADR records the trade-off.

## Dependencies
- Upstream: ADR-0012, ADR-0016, ADR-0017, ADR-0021
- Downstream: canvas-web, agent Yjs clients
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - offline-diff-sync | ravintio-implement | Server change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 5:40 PM UTC

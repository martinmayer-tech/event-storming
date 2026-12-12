# Design - 0000087-memory-canvas-unload

## Feature
- Problem: with `SYNC_STORAGE=memory`, a canvas loses its stickies and phase when it unloads. The contract says memory mode keeps canvases until a restart.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000086)
- Feature ID: 0000087-memory-canvas-unload
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.16, and the product 0.24.42.

## Product Layer
- User stories:
  - US-001: As a developer on a memory-mode server, I find a canvas as I left it after its last client leaves.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0011, ADR-0014
- Integrations: Hocuspocus document load and store

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: memory mode holds each stored canvas state until a restart, as the other memory stores do.
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: a memory document store gives Hocuspocus the same load and store hooks as PostgreSQL.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns the canvas documents in both modes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the memory document store, its wiring, its test, and the docs and quirk Q-22 that state the old loss
- Out: any limit on memory-mode canvases. Memory mode serves development and the browser suites.
- Deferred: none

## Assumptions
- No test relies on a memory canvas that empties on unload. Impact if wrong: that test fails in the full suite and the run fixes it.

## Risks
- Memory mode grows with each canvas until a restart: likelihood low, impact low. Mitigation: the contract states it.

## Dependencies
- Upstream: ADR-0011, ADR-0014
- Downstream: the Playwright suites, which use memory mode
- Approved dependencies: none new. `@hocuspocus/extension-database` exists.

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - memory-canvas-unload | ravintio-implement | storage wiring fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 10:18 PM UTC

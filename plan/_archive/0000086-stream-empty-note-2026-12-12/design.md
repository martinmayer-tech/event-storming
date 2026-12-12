# Design - 0000086-stream-empty-note

## Feature
- Problem: a `sticky.added` event carries `note: ""`, which the `Sticky` schema forbids. The sticky routes and export omit it.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000085)
- Feature ID: 0000086-stream-empty-note
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.15, and the product 0.24.41.

## Product Layer
- User stories:
  - US-001: As an agent reading the event stream, I get each added sticky in the same shape as `GET /stickies`.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0021, ADR-0024
- Integrations: the event stream and MCP `get_changes`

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
  - sync-server: the event stream `readSticky` drops an empty or non-string note, as board-model does.
- Dependency order: sync-server, then docs.
- Data ownership: the canvas document stays as written. No stored data changes.
- Deployment: unchanged
- API versioning: none. The event now matches the published schema.

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the `sticky.added` sticky shape, its test, and the docs that state it
- Out: refusing `note: ""` in the Yjs update check, which would break older writers
- Deferred: none

## Assumptions
- No reader relies on `note: ""` in `sticky.added`. Impact if wrong: that reader sees no note key, as `GET /stickies` already gives.

## Risks
- The two `readSticky` copies drift again: likelihood low, impact low. Mitigation: a test writes the raw map and checks the event.

## Dependencies
- Upstream: ADR-0021, ADR-0024
- Downstream: agent-mcp `get_changes`
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - stream-empty-note | ravintio-implement | event shape fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 9:57 PM UTC

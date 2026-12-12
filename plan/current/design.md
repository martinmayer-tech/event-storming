# Design - 0000068-reinvite-keeps-streams

## Feature
- Problem: a re-invite with the same role closes the member's connections. Any role change also ends their event stream, and the MCP feed reads that as lost access.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000067)
- Feature ID: 0000068-reinvite-keeps-streams
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.7, and the product 0.24.23.

## Product Layer
- User stories:
  - US-001: As a member, a re-invite with my current role leaves my session alone.
  - US-002: As an agent on a member's token, a role change keeps my change feed open.
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0014, ADR-0021, ADR-0034
- Integrations: the invite route and the event stream

## Architecture Layer
- Latency target: unchanged
- Availability target: better. Fewer needless disconnects.
- Scalability target: unchanged
- Security: unchanged. A removal or revocation still closes every connection and stream.
- Data privacy: unchanged
- Observability: no `role-changed` log line for a same-role re-invite
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: `putInvite` returns `unchanged` for a member who already holds the role. The route then closes nothing. `closeConnections` takes a cause. On `role-changed` the Yjs connections close, and event streams stay open.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns membership. No stored data changes.
- Deployment: unchanged
- API versioning: none. The routes keep their shapes.

## Component Paths
- src/sync-server/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the same-role check, the close cause, their tests, and docs
- Out: the MCP feed's handling of 4401, which ADR-0034 fixes and which still fits a real loss of access
- Deferred: none

## Assumptions
- A stream that opens during a role change may still close, through the access version check. Impact if wrong: one rare reconnect.

## Risks
- A future listener needs the close on a role change: likelihood low, impact low. Mitigation: the listener type names the cause.

## Dependencies
- Upstream: ADR-0014, ADR-0021, ADR-0034
- Downstream: canvas-web Share panel, agent-mcp change feed
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - same-role-reinvite | ravintio-implement | Server change |
| REQ-002 - role-change-keeps-stream | ravintio-implement | Server change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 4:46 PM UTC

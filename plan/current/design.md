# Design - 0000089-history-merge-kind

## Feature
- Problem: a merged history entry keeps the old sticky kind while its time and excerpt move on.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000088)
- Feature ID: 0000089-history-merge-kind
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.17, and the product 0.24.44.

## Product Layer
- User stories:
  - US-001: As a canvas member reading history, I see the kind a sticky took in the latest merged change.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0023, ADR-0028, ADR-0088
- Integrations: the history route, the history push, and MCP `get_history`

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions / PostgreSQL
- Build target: node (sync-server)
- Components:
  - sync-server: `mergeLatest` takes the time, kind, and excerpt as one change and sets all three in both stores.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns `canvas_history`. The update writes an existing column. No schema change.
- Deployment: unchanged
- API versioning: none. The entry shape stays the same.

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the merge of the kind in both stores, the recorder call, tests, and the docs that state it
- Out: rewriting entries merged before this change
- Deferred: none

## Assumptions
- No reader relies on the first kind of a merged entry. Impact if wrong: that reader sees the later kind, as the queued coalescing already gives.

## Risks
- A caller passes the kind and excerpt in the wrong order: likelihood low, impact low. Mitigation: one named change object.

## Dependencies
- Upstream: ADR-0023, ADR-0028, ADR-0088
- Downstream: canvas-web History panel, agent-mcp `get_history`
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - history-merge-kind | ravintio-implement | store fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 10:49 PM UTC

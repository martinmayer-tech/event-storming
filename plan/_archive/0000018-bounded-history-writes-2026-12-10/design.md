# Design - 0000018-bounded-history-writes

## Feature
- Problem: the history write queue has no bound, so memory and push lag grow when PostgreSQL falls behind.
- Adoption mode: standard-iterative (signal: archive of 0000015 exists)
- Feature ID: 0000018-bounded-history-writes
- Discovery: see `plan/current/discovery.md`
- Version: 0.12.0 (minor, sync-server behaviour change)

## Product Layer
- User stories:
  - US-001: As a workshop host, I keep a responsive canvas under heavy edits, so that a slow database cannot exhaust server memory.
- Acceptance criteria confirmed: 3
  - AC-1: queued updates for one actor and sticky coalesce into one write. The stored entries match the uncoalesced result.
  - AC-2: each canvas queue holds at most 1,000 writes. The recorder drops the rest and logs `history-dropped` with the canvas id and a count.
  - AC-3: the Postgres store trims once per 100 inserts per canvas, and the table never holds more than 10,000 rows per canvas.
- Constraints: ADR-0023. `docs/agent-api.md` promises at most 10,000 entries per canvas.
- Integrations: none

## Architecture Layer
- Latency target: a history push p95 stays under 2 s, as in 0000009
- Availability target: not applicable
- Scalability target: at most 1,000 queued writes per canvas
- Security: no change to auth or access. Logs hold the canvas id and counts only.
- Data privacy: no regulated data. History excerpts keep their 0000009 rules.
- Observability: `history-dropped` log event
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js, PostgreSQL, Vitest
- Components: `sync-server` records and stores the canvas history
- Data ownership: `sync-server` owns `canvas_history`. No schema change.
- Deployment: no change
- API versioning: not applicable. The REST and MCP contracts stay the same.

## Component Paths
- src/sync-server/
- docs/

## Scope
- In:
  - update coalescing in the recorder
  - the per-canvas queue cap and its log event
  - the batched cap delete in the Postgres store
- Out: changes to the history schema, the API, or canvas-web
- Deferred: none

## Assumptions
- One sync-server process writes each canvas. Impact if wrong: two processes could each add 99 rows before a trim, so a canvas could pass 10,000 rows.

## Risks
- A big import past 1,000 stickies drops history entries for the rest: likelihood medium, impact low. The log names the count.
- The trim keeps as few as 9,901 rows right after a trim: likelihood high, impact low. The API promises at most 10,000, not exactly 10,000.

## Dependencies
- Upstream: PR #15
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - bounded-history-writes | ravintio-implement | Recorder and store logic with unit and database tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 10:15 PM UTC

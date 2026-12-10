# Design - 0000009-presence-history

## Feature
- Problem: the north star asks that agent actions show as agent-authored in the presence list and history. Neither exists yet.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000008, 0000014, and 0000016)
- Feature ID: 0000009-presence-history
- Discovery: see `plan/current/discovery.md`
- Version: 0.9.0 (minor bump from 0.8.0, new routes and a new table)

## Product Layer
- User stories:
  - US-001: As a collaborator, I see who works on the canvas now, with agents marked, so that I know who edits beside me
  - US-002: As a collaborator, I read the canvas edit history with each actor and agent marks, so that I can trace a change
  - US-003: As an owner, I keep every sticky add, edit, move, and delete with its actor, so that the history survives a restart
  - US-004: As an agent, I read presence and history through the REST API, so that I know who changed what
  - US-005: As an agent, I read presence and history through MCP tools, so that I need no HTTP code
- Acceptance criteria confirmed: 5 stories at brief level. P1 expands each story.
- Constraints: ADR-0019, ADR-0021, ADR-0022
- Integrations: Hocuspocus stateless messages, the agent REST API, and the MCP server of 0.8.0

## Architecture Layer
- Latency target: a presence change reaches a connected browser with p95 below 500 ms. A history entry reaches it with p95 below 2 s. Both on a local run.
- Availability target: a history write failure never blocks a canvas edit. The server logs it and drops the entry.
- Scalability target: at most 10,000 history entries per canvas. Edits to one sticky by one actor within 5 s merge into one entry, so a drag writes one row.
- Security:
  - The server names actors from verified data only: `preferred_username` for a person, the token name for an agent. Awareness state from a client never sets a name.
  - Presence and history need read access to the canvas, as for the sticky routes.
  - Data classification: internal. History holds display names and sticky text excerpts.
- Data privacy: history keeps display names, never email addresses. The 10,000-entry cap bounds retention.
- Observability: the server logs a failed history write with the canvas id and error code.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript on Node 22, Hocuspocus 4.10, `pg` with PostgreSQL 16, React 19, MCP SDK 1.32.2 / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - sync-server: a presence registry, a history recorder on each loaded document, and migration 004. A memory history store serves tests.
  - sync-server routes: `GET /presence` and `GET /history?before&limit`, plus stateless pushes to browsers
  - canvas-web: a presence list and a history panel with a text "Agent" badge
  - agent-mcp: tools `list_presence` and `get_history`
  - e2e: a browser test in which a person sees an agent in presence and history
- Dependency order: sync-server, then canvas-web and agent-mcp, then e2e.
- Data ownership: sync-server owns `canvas_history`. The presence registry stays in memory.
- Deployment: migration 004 runs at start, as 001 to 003 do. No Compose change.
- API versioning: the new routes join `/api/v1`. The change adds and breaks nothing.

## Component Paths
- src/sync-server/
- src/canvas-web/
- src/agent-mcp/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In:
  - Presence fed by Yjs connections, event streams, and REST calls within the last 60 s
  - A persistent history with actor kind, id, display name, action, sticky id, and a text excerpt of at most 80 characters
  - Browser panels, REST routes, and MCP tools
- Out: undo from history, live cursors, and history of access and token changes
- Deferred: history search and filters. Paging by time meets the north star.

## Assumptions
- Keycloak sets `preferred_username` for every account - impact if wrong: the server shows "Person" with the short subject id
- A REST caller counts as present for 60 s after its last call - impact if wrong: a later row tunes the window

## Risks
- A drag floods the history table: likelihood high, impact medium. Mitigation: the 5 s merge per actor and sticky.
- History grows without bound: likelihood medium, impact medium. Mitigation: the 10,000-entry cap, enforced on insert.
- A client fakes a name: likelihood medium, impact medium. Mitigation: names come from verified tokens only.
- History text leaks to a reader who lost access: likelihood low, impact low. Mitigation: each read checks current access.

## Dependencies
- Upstream: rows 0000001 to 0000008
- Downstream: rows 0000010 and 0000011 render beside the new panels
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - presence-list | ravintio-implement | Registry, stateless push, and the browser list |
| REQ-002 - history-panel | ravintio-implement | Browser panel over the history route and pushes |
| REQ-003 - history-record | ravintio-implement | Migration 004, stores, and the recorder |
| REQ-004 - presence-history-api | ravintio-implement | Two REST routes and the OpenAPI update |
| REQ-005 - presence-history-mcp | ravintio-implement | Two MCP tools over the new routes |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 05:26 AM UTC

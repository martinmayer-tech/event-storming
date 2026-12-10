---
title: "Feature Brief - Presence and history"
summary: "A presence list and an edit history show each actor on a canvas, and mark agent-authored actions."
status: "approved"
version: "0.9.0"
---
# Feature Brief - Presence and history

**Feature ID:** 0000009-presence-history

## Business Goal

The north star asks that agent actions show as agent-authored in the presence list and history. Agents now edit a canvas through REST and MCP, but nothing tells a person who else is at work. This row adds a presence list and a persistent edit history. Each names its actor and marks agents with a text badge.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Presence list | As a collaborator, I see who works on the canvas now, with agents marked, so that I know who edits beside me | must-have | 1 |
| History panel | As a collaborator, I read the canvas edit history with each actor and agent marks, so that I can trace a change | must-have | 1 |
| History record | As an owner, I keep every sticky add, edit, move, and delete with its actor, so that the history survives a restart | must-have | 1 |
| REST reads | As an agent, I read presence and history through the REST API, so that I know who changed what | must-have | 1 |
| MCP reads | As an agent, I read presence and history through MCP tools, so that I need no HTTP code | must-have | 1 |

## Waves

One wave. The browser panels and the agent reads share one registry and one table.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `sync-server` | A presence registry, a history recorder, migration 004 `canvas_history`, and two read routes |
| `canvas-web` | A presence list and a history panel |
| `agent-mcp` | Tools `list_presence` and `get_history` |
| `e2e` | A browser test in which a person sees an agent in presence and history |

### Data Ownership

- `sync-server` owns `canvas_history`. Other components read it only through `/api/v1`.
- The presence registry lives in the memory of the sync server. Nothing stores it.

### Integration Points

- The sync server pushes presence and new history entries to browsers as Hocuspocus stateless messages.
- `GET /api/v1/canvases/{canvasId}/presence` and `GET /api/v1/canvases/{canvasId}/history` serve agents and the browser.
- `agent-mcp` calls both routes with its agent token.

## Stack

No new library. The row uses the 0.8.0 stack: Hocuspocus 4.10, `pg`, React 19, and the MCP SDK 1.32.2.

## Scope Boundaries

### In Scope

- A server-side presence registry fed by Yjs connections, event streams, and REST calls.
- A history table with actor kind, actor id, display name, action, sticky id, and a text excerpt.
- Browser panels with a text "Agent" badge, so colour is not the only cue.
- REST routes, MCP tools, docs, and an ADR.

### Out of Scope

- Undo or restore from history. The north star does not ask for it.
- Live cursors of other people. Presence lists actors, not pointer positions.
- History of canvas access changes and token changes.

### Deferred

- History search and filters. The panel pages back by time, which meets the north star.

## Non-Functional Requirements

| Category | Target |
|----------|--------|
| Latency | A presence change reaches a connected browser with p95 below 500 ms on a local run |
| Latency | A history entry reaches a connected browser with p95 below 2 s on a local run |
| Retention | The server keeps at most 10,000 history entries per canvas and drops the oldest first |
| Privacy | No email address appears in presence, history, or a route response |

## Constraints and Assumptions

### Constraints

- The server names each actor from verified data: the token's `preferred_username`, or the agent token name. Clients never set their own name.
- The history migration is additive.

### Assumptions

- A person's `preferred_username` serves as a display name. Keycloak sets it for every account.
- A REST caller counts as present for 60 s after its last call.

## Scenario Paths

**Happy path:** a person opens a canvas and sees their name in the presence list. An agent adds a sticky through MCP. The presence list shows the agent with an "Agent" badge, and the history panel shows the add with the same badge.

**First-run path:** on a new canvas the presence list shows only the person, and the history panel reads "No changes yet".

**Error / sad path:** a viewer reads presence and history but cannot edit. A request without a valid token gets `401`. A history read with a bad cursor gets `400 invalid-request`.

**Cross-session continuity:** history survives a server restart in PostgreSQL. Presence rebuilds from the live connections after a restart.

## Acceptance Criteria

The requirement files in `plan/current/requirements/` hold the criteria.

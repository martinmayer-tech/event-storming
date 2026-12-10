---
title: "Feature Brief - MCP server for agents"
summary: "Agents reach a canvas through an MCP server that wraps the agent REST API and event stream."
status: "approved"
version: "0.8.0"
---
# Feature Brief - MCP server for agents

**Feature ID:** 0000008-agent-mcp

## Business Goal

The north star asks for an agent API in REST and WebSocket, plus an MCP server for agents. Row 0000007 built the REST API and the event stream. Many agent hosts, such as Claude Code and Claude Desktop, call tools through the Model Context Protocol, not raw HTTP. This row ships an MCP server, so such an agent reads and edits a canvas with no glue code.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Canvas tools | As an agent, I list, read, add, edit, move, re-kind, and delete stickies through MCP tools | must-have | 1 |
| Canvas file tools | As an agent, I export and import a canvas file through MCP tools | must-have | 1 |
| Change feed tool | As an agent, I read the sticky changes since my last call, so that I react while humans edit | must-have | 1 |
| Setup guide | As an agent developer, I read one page that shows how to start the server and wire it into an MCP host | must-have | 1 |

## Waves

One wave. Every tool depends on the shared configuration and API client.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `agent-mcp` | New. A stdio MCP server that calls the agent REST API and reads the event stream |
| `e2e` | A browser test in which an MCP agent and a person edit one canvas |

### Data Ownership

- `agent-mcp` owns no stored data. It keeps a bounded in-memory buffer of stream events for one process.
- `sync-server` keeps owning every canvas and token. `agent-mcp` reaches them only through `/api/v1`.

### Integration Points

- `agent-mcp` calls `/api/v1/canvases/{canvasId}/stickies`, `export`, and `import` with `Authorization: Bearer {agent token}`.
- `agent-mcp` opens `/api/v1/canvases/{canvasId}/events` with the token in the `Authorization` header.
- An MCP host starts `agent-mcp` as a child process and talks to it over stdio.

## Stack

- `@modelcontextprotocol/sdk` 1.32.2, the official TypeScript SDK.
- `zod` 4.6.7 for tool input schemas and configuration, as the library standards prefer.
- `ws` 8.23.2, already in the lockfile, for the event stream with a header token.
- `board-model` for the sticky kinds and limits.

## Scope Boundaries

### In Scope

- A stdio MCP server with tools for every sticky action, export, import, and a change feed.
- Configuration through environment variables for the server address, canvas, and token.
- Errors that carry the API's error code to the agent.
- A setup page, component docs, and a README section.

### Out of Scope

- An MCP transport over HTTP. It would need its own authentication path.
- Token issue and revocation through MCP. Only a signed-in owner manages tokens.
- Presence and history marks for agent actions. Row 0000009 adds them.

### Deferred

- MCP resource subscriptions for canvas changes. The change feed tool covers the need, and many hosts do not support subscriptions yet.

## Non-Functional Requirements

| Category | Target |
|----------|--------|
| Latency | A sticky that an MCP tool adds reaches a connected browser with p95 below 200 ms on a local run |
| Token secrecy | The server never writes the token to stdout, stderr, or a tool result |
| Memory | The change buffer holds at most 1,000 events and drops the oldest first |
| Compatibility | The MCP server works against the 0.7.0 agent API with no server change |

## Constraints and Assumptions

### Constraints

- The MCP server calls only routes that `src/sync-server/docs/openapi.yaml` lists.
- One process serves one canvas with one token.

### Assumptions

- The MCP host starts the server as a child process and passes environment variables.
- An agent needs about one canvas per process, as the token model sets.

## Scenario Paths

**Happy path:** a developer adds `event-storming-mcp` to their MCP host with a canvas id and an editor token. The agent calls `add_sticky`, and the browser shows the sticky at once. The agent then calls `get_changes` and sees a sticky a person added.

**First-run path:** on an empty canvas `list_stickies` returns no stickies, and `get_changes` returns the snapshot cursor with no events.

**Error / sad path:** a missing token stops the server at start with a message that names the variable. A viewer token gets a tool error with the code `read-only`. A revoked token gets `invalid-token`. A lost event stream reconnects with backoff and reports the gap.

**Cross-session continuity:** the server holds no state that outlives the process. A restart begins a new change feed from a fresh snapshot.

## Acceptance Criteria

The requirement files in `plan/current/requirements/` hold the criteria.

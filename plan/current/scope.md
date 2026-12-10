---
title: "Scope - MCP server for agents"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.8.0"
---
# Scope - MCP server for agents

**Feature:** 0000008-agent-mcp
**Version:** 0.8.0

## In Scope

- A new component `agent-mcp` at `src/agent-mcp`, package `@event-storming/agent-mcp` at version 0.8.0, with the bin `event-storming-mcp` (REQ-004, ADR-0022).
- A stdio MCP server on `@modelcontextprotocol/sdk` 1.32.2 that serves one canvas per process (REQ-001, ADR-0022).
- Configuration through `EVENT_STORMING_URL`, `EVENT_STORMING_CANVAS`, and `EVENT_STORMING_TOKEN`, with exit code 1 on a missing or bad value (REQ-001).
- Sticky tools `list_stickies`, `get_sticky`, `add_sticky`, `update_sticky`, and `delete_sticky` over the `/api/v1` routes (REQ-001).
- Canvas file tools `export_canvas` and `import_canvas` (REQ-002).
- `zod` 4.6.7 input schemas that mirror the `board-model` limits and refuse bad input before any HTTP call (REQ-001, REQ-002).
- Tool errors in the form `{status} {error code}` from the API body (REQ-001).
- A `get_changes` tool over the event stream, with a cursor, `waitMs` up to 30,000 ms, a gap flag, and a 1,000-event buffer (REQ-003).
- Reconnects with backoff from 1 s to 30 s, and a stop after close code 4401 (REQ-003).
- A token that appears only in the `Authorization` header, never in stdout, stderr, or a tool result (REQ-001, REQ-003).
- `docs/agent-mcp.md`, component docs, a link from `docs/api-index.md`, and a README section (REQ-004).
- A Playwright test in which a browser and an MCP agent edit one canvas (REQ-004).

## Out of Scope

- An MCP transport over HTTP. It would need its own authentication path.
- A canvas argument per tool, or several canvases in one process. One token binds one canvas (ADR-0019).
- Token issue and revocation through MCP. Only a signed-in owner manages tokens.
- Agent marks in the presence list and the edit history. Row 0000009 adds them.
- A change to the sync server, its OpenAPI file, Compose, or the CI services.
- A change feed that outlives the process. A restart begins a new feed.

## Deferred

- MCP resource subscriptions for canvas changes. Blocked: an agent must poll `get_changes` and cannot receive a push. Many hosts lack subscription support today.

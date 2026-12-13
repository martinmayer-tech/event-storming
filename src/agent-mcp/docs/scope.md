---
title: "Scope: Agent MCP Server"
summary: "What the agent MCP server covers."
status: "active"
version: "0.8.0"
---
# Scope - Agent MCP Server

**Component:** agent-mcp

## In Scope

- A stdio MCP server with tools for every sticky action, canvas export and import, and a change feed (ADR-0022). Other tools read presence and history, read and set the phase, and send and read chat (ADR-0035).
- Configuration through three environment variables, one canvas per process.
- Tool errors that carry the API status and error code.
- The bin `event-storming-mcp` and the setup page `docs/agent-mcp.md`.

## Out of Scope

- An MCP transport over HTTP.
- Token management through MCP.
- Presence and history marks (roadmap row 0000009).
- MCP resource subscriptions for canvas changes. They wait for wider host support.

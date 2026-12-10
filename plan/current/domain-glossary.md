---
title: "Domain Glossary - MCP server for agents"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.8.0"
---
# Domain Glossary - MCP server for agents

**Feature:** 0000008-agent-mcp
**Version:** 0.8.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Agent | A program that acts on a canvas with an agent token rather than a human sign-in | digital collaborator, bot | sync-server, canvas-web, agent-mcp, e2e |
| Agent token | A credential bound to one canvas and one role, `editor` or `viewer`. It expires after 1 to 365 days. sync-server owns it. | API token | sync-server, canvas-web, agent-mcp |
| Token secret | The string `esa_` plus 43 base64url characters from 32 random bytes. agent-mcp reads it from `EVENT_STORMING_TOKEN`. | token value | sync-server, canvas-web, agent-mcp |
| Revocation | The owner's act that ends a token at once. It closes every open connection of the token within 1 s. | revoke | sync-server, canvas-web, agent-mcp |
| Actor | The writer of a change: kind `human` with an OIDC subject, or kind `agent` with a token id | author | sync-server, agent-mcp |
| Event stream | The JSON WebSocket at `/api/v1/canvases/{id}/events` that sends a snapshot and then each sticky change | stream | sync-server, agent-mcp |
| Update check | The schema check of the stickies that an update changes, run on the shadow document. A failure gives `invalid-update`. | server-side validation | board-model, sync-server |
| Convergence | The state in which every copy of a canvas gives the same `listStickies` output after all updates arrive | eventual consistency | board-model, sync-server |
| MCP | The Model Context Protocol, a JSON-RPC protocol through which an AI host calls tools that a server offers | Model Context Protocol | agent-mcp, docs |
| MCP server | The agent-mcp process. It offers the 8 canvas tools over stdio and calls the agent API for one canvas. | `event-storming-mcp` | agent-mcp, docs, e2e |
| MCP host | The application that starts an MCP server as a child process and passes tool calls from a model, such as Claude Code | MCP client, host | agent-mcp, docs |
| Stdio transport | The MCP link over the child process's stdin and stdout. Stdout carries only protocol messages. | stdio | agent-mcp |
| Tool | A named action that the MCP server offers, with a `zod` input schema, such as `add_sticky` | MCP tool | agent-mcp, docs |
| Tool result | The answer to a tool call: `structuredContent` with the API JSON, a text copy, and `isError` on failure | tool response | agent-mcp |
| Tool error | A tool result with `isError: true` and the text `{status} {error code}`, such as `403 read-only` | error result | agent-mcp, docs |
| Change feed | The in-process buffer of stream events and the `get_changes` tool that reads it | feed | agent-mcp, docs |
| Sequence number | The integer `seq` that the change feed gives each event, from 1 upwards for the life of the process | seq | agent-mcp |
| Cursor | The sequence number of the last event a `get_changes` call returned. The agent passes it back as `after`. | position | agent-mcp, docs |
| Gap | A `get_changes` flag that reads true when the feed may lack events after `after`. Causes: a buffer drop, a reconnect, or a cursor from another process. | missed events | agent-mcp, docs |
| Long poll | A `get_changes` call with `waitMs` above 0 that waits for the next event or the end of `waitMs` | wait | agent-mcp |
| Access lost | The state after a 4401 close or a refused token. Reconnects stop and `get_changes` returns `401 access-lost`. | access-lost | agent-mcp |

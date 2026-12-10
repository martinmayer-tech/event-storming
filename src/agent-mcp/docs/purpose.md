---
title: "Purpose: Agent MCP Server"
summary: "Why the agent MCP server exists and what it does."
status: "active"
version: "0.8.0"
---
# Purpose - Agent MCP Server

**Component:** agent-mcp
**Type:** component-pack (a stdio process on Node.js 22)
**Feature:** 0000008-agent-mcp

## Summary

Agent MCP Server lets an agent in an MCP host read, write, and follow one canvas through tools. It turns each tool call into a call to the agent REST API of `sync-server`. It holds the canvas event stream open and serves its changes through `get_changes` (ADR-0022).

## Responsibilities

- Serve the MCP protocol over stdio with `@modelcontextprotocol/sdk`, under the server name `event-storming`.
- Read `EVENT_STORMING_URL`, `EVENT_STORMING_CANVAS`, and `EVENT_STORMING_TOKEN` at start, and exit with code 1 on a missing or bad value.
- Serve `list_stickies`, `get_sticky`, `add_sticky`, `update_sticky`, and `delete_sticky` over the sticky routes.
- Serve `export_canvas` and `import_canvas` over the export and import routes.
- Check every tool input with `zod` schemas that mirror the `board-model` limits.
- Return the API JSON as structured content and a text copy, and each failure as `{status} {code}`.
- Number each sticky change from the event stream, keep the latest 1,000, and serve them through `get_changes`.
- Log JSON lines to stderr only, with no token and no sticky text.

## Not Responsible For

- Token issue, list, and revoke. `sync-server` owns them.
- Storage of canvases, tokens, or any other data. The component owns no data.
- Schema enforcement beyond input checks. `board-model` and the `sync-server` update check own it (ADR-0020).
- An MCP transport over HTTP.
- Presence and history marks.

## Users

- Agent developers who wire the server into an MCP host. `docs/agent-mcp.md` is their setup page.
- The `e2e` suite, which starts the bin over stdio in `src/e2e/tests/agent-mcp.spec.ts`.

---
title: "Dependencies: Agent MCP Server"
summary: "What the agent MCP server depends on and what depends on it."
status: "active"
version: "0.8.0"
---
# Dependencies - Agent MCP Server

**Component:** agent-mcp

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `@modelcontextprotocol/sdk` | npm runtime, 1.32.2 | `McpServer`, `StdioServerTransport`, and the input checks. The tests use `Client` and `InMemoryTransport`. |
| `zod` | npm runtime, 4.6.7 | Tool input schemas and the config parse |
| `ws` | npm runtime, 8.23.2 | The event stream client, with the `Authorization` header |
| `tsx` | npm runtime | The bin loads it to run `src/main.ts` as TypeScript |
| `board-model` | workspace package | `STICKY_KINDS` and `MAX_STICKY_TEXT_LENGTH` for the schemas. The `Sticky` and `StickyPatch` types for the feed. |
| `sync-server` | network | The sticky, export, and import routes and the event stream under `/api/v1` (ADR-0021) |
| `sync-server` | workspace package, dev | The tests start a real server with `createSyncServer` and sign tokens with `createTestKeys` |
| `@hocuspocus/provider` and `yjs` | npm dev | The tests open a browser-like Yjs client on the same canvas |
| `@types/ws` | npm dev, 8.18.2 | Types for `ws` |

The SDK also installs `express`, `hono`, and `ajv` for its HTTP transports. The stdio server never loads them.

## Downstream

| Dependent | Kind | Use |
|-----------|------|-----|
| MCP hosts | process | Start the bin and speak MCP over stdio |
| `e2e` | workspace package, dev | `src/e2e/tests/agent-mcp.spec.ts` starts the bin through the SDK `StdioClientTransport` |

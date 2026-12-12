---
title: "Quirks: Agent MCP Server"
summary: "Unusual behaviour in the agent MCP server and the reasons for it."
status: "active"
version: "0.16.1"
---
# Quirks - Agent MCP Server

**Component:** agent-mcp

## Quirks

| ID | Quirk | Reason | Where |
|----|-------|--------|-------|
| Q-1 | The bin registers `tsx` and imports `src/main.ts`, with no build step | `board-model` exports TypeScript source, so a plain `tsc` build would not run under Node (ADR-0022) | `bin/event-storming-mcp.mjs` |
| Q-2 | A bad tool input returns the SDK text `MCP error -32602: Input validation error`, not `{status} {code}`, and writes no `tool-error` log line | The SDK checks the input before the tool handler runs | `@modelcontextprotocol/sdk`, `McpServer` |
| Q-3 | `0 file-too-large` carries no `status` in its log line | The tool refuses the file before any request | `src/tools/canvasFile.ts` |
| Q-4 | After a reconnect, `gap` reads true for each `after` at or below the `seq` at the reconnect, until a later event moves the cursor past it | Changes between the lost stream and the reopen never reached the buffer. The feed cannot tell which. | `src/changeFeed.ts`, `page` |
| Q-5 | A refused upgrade other than 401 `invalid-token`, such as 403 `forbidden` or 404 `canvas-not-found`, retries with backoff for as long as the process runs | Only a token refusal is final. A canvas can gain an owner later. | `src/changeFeed.ts`, `refused` |
| Q-6 | `get_changes` with an `after` above the highest `seq` returns `gap: true` and a `cursor` that drops to the highest `seq` | A cursor from an earlier process does not fit the sequence of this one | `src/changeFeed.ts`, `page` |
| Q-7 | Without the renewal variables, the process keeps an OpenID Connect token as it is | The sync server refuses it at expiry, and the feed reports `401 access-lost`. The renewal variables fix this (ADR-0034). | `src/config.ts`, `src/tokenSource.ts` |
| Q-8 | A long poll can arm its timer more than once | A Node timer can fire a fraction of a millisecond early. `wait` then arms it again for the remaining time (ADR-0030). | `src/changeFeed.ts`, `wait` |
| Q-9 | `main.ts` loads the MCP SDK and the server modules with dynamic imports | A config error then exits before the SDK and server modules load (ADR-0048) | `src/main.ts` |

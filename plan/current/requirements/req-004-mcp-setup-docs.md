---
title: "Requirement: REQ-004 - MCP setup and docs"
summary: "A bin starts the MCP server in one command, a setup page wires it into an MCP host, and a browser test proves the loop."
status: "active"
version: "0.8.0"
---
# Requirement: REQ-004 - MCP setup and docs

**Feature:** 0000008-agent-mcp
**Source:** US-004
**Priority:** must-have

## User Story

As an agent developer, I start the server with one command and wire it into an MCP host from one page. My agent then edits a canvas in minutes.

## Functional Requirements
- Components: agent-mcp for the bin and component docs, docs for the setup page, e2e for the browser test.
- `@event-storming/agent-mcp` declares the bin `event-storming-mcp`. The bin runs `src/main.ts` through the `tsx` loader, with no build step.
- The bin starts the stdio server with the env config of REQ-001. It writes no byte to stdout outside the MCP protocol.
- `src/agent-mcp/component.yml` and `src/agent-mcp/docs/` describe the component, its tools, and its env vars.
- `docs/agent-mcp.md` holds:
  - the install and start commands
  - the three env vars, their defaults, and their patterns
  - an MCP host config example with the command, args, and env
  - each of the 8 tools with its input, its output, and an example
  - the `get_changes` cursor, `waitMs`, `gap`, and `401 access-lost` rules
  - the tool error format `{status} {error code}` and a link to the error table in `docs/agent-api.md`
- `docs/api-index.md` and `README.md` link to `docs/agent-mcp.md`. The README gains an **MCP server** section of at most 15 lines.
- `src/e2e/tests/agent-mcp.spec.ts` runs a browser and an MCP agent on one canvas.
  - The agent runs the built bin through the SDK `StdioClientTransport`, with an editor token that the owner issues in the test.
- CI runs the agent-mcp tests and the new e2e spec in the existing jobs.

## Acceptance Criteria
- [ ] AC-1: One command starts the server
  - Given a built workspace and the three env vars for a real sync server
  - When an SDK client starts `event-storming-mcp` over stdio
  - Then the server reports name `event-storming` and version `0.8.0`
  - And `tools/list` returns exactly the 8 tool names, each with an input schema
  - And a `list_stickies` call succeeds, and stdout holds only valid JSON-RPC lines
- [ ] AC-2: The setup page covers every tool and variable
  - Given `docs/agent-mcp.md`, `docs/api-index.md`, and `README.md`
  - When a docs test reads them
  - Then `docs/agent-mcp.md` names all 8 tools and all 3 env vars and holds one MCP host config block
  - And `docs/api-index.md` and `README.md` each link to `docs/agent-mcp.md`
  - And the page names only routes that appear in `openapi.yaml`
- [ ] AC-3: A browser and an MCP agent edit one canvas
  - Given a signed-in owner in a browser on an empty canvas and an MCP agent with an editor token
  - When the agent calls `add_sticky` with text `From MCP`
  - Then the browser shows a sticky `From MCP` within 2 s
  - And after the person adds a sticky `From browser`, the agent's `get_changes` with `waitMs` 5000 returns its `sticky.added` with a human actor
  - And after the agent calls `delete_sticky` on `From MCP`, the browser shows only `From browser`

## Dependencies
- REQ-001, REQ-002, and REQ-003: the tools that the docs and the browser test cover
- 0000007-agent-api: the **Agents** section of the **Share** panel issues the token in the test
- e2e: the Playwright setup and the `createSyncServer` harness

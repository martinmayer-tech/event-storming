---
title: "Risk Register - Agent MCP server"
summary: "Technical, operational, security, and compliance risks of the MCP server with their mitigations."
status: "active"
version: "0.8.0"
---
# Risk Register - Agent MCP server

**Feature:** 0000008-agent-mcp
**Version:** 0.8.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | The agent token leaks through a stderr log, an error message, or a tool result, and a stranger edits the canvas | medium | high | The server keeps the token in one module and sends it only in the `Authorization` header. Errors pass through as `{status} {error code}` only. A start-up failure names the variable, never its value. A test scans stdout, stderr, and every tool result for the token. | open |
| R-002 | security | Canvas text holds a prompt injection that steers the agent into deleting or rewriting stickies | medium | high | The server returns canvas text as data inside structured content and never as instructions. Tool descriptions state that sticky text is untrusted user data. The token role caps the damage, and a viewer token cannot write. `docs/agent-mcp.md` tells hosts to confirm destructive tools. | open |
| R-003 | security | The SDK pulls `express`, `hono`, and `ajv` into the install for HTTP transports, which widens the dependency surface | high | low | The server imports only the stdio transport, so stdio never loads them. `pnpm audit` gates the release. The lockfile pins the SDK at 1.32.2. | open |
| R-004 | technical | A stray `console.log` or a dependency writes to stdout and corrupts the JSON-RPC stream | medium | high | Every log goes to stderr through one logger. A lint rule bans `console.log` in `src/agent-mcp/src`. An integration test spawns the bin and checks that each stdout line parses as JSON-RPC. | open |
| R-005 | technical | The change buffer grows without limit on a busy canvas and the process runs out of memory | low | medium | The buffer caps at 1,000 events and drops the oldest first. `get_changes` reports `gap` true when it dropped events after `after`. A unit test pushes 1,500 events and checks the cap. | open |
| R-006 | operational | A sync server outage makes every MCP process reconnect at once and load the server when it returns | medium | medium | Reconnects back off from 1 s, doubling to 30 s. A 4401 close stops reconnects for good. A unit test drives the backoff with fake timers. | open |
| R-007 | technical | The tool schemas drift from the 0.7.0 `openapi.yaml`, so a tool calls a route or sends a field the API lacks | medium | medium | The client calls only the `/api/v1` routes that `src/sync-server/docs/openapi.yaml` lists. Tool schemas take limits and kinds from board-model. Integration tests run every tool against a real in-process sync server. | open |
| R-008 | technical | `zod` 4.6.7 and the SDK 1.32.2 disagree on schema conversion, so a host sees a wrong JSON Schema for a tool | low | medium | The P0 spike listed a tool whose JSON Schema held `maxLength: 500`. A test lists all 8 tools and checks each input schema for its limits. Both versions sit pinned in the lockfile. | open |
| R-009 | security | The owner revokes the token, but the MCP process keeps running and keeps retrying writes | medium | low | A 4401 close stops stream reconnects, and `get_changes` returns `401 access-lost`. Every REST call fails with `401 invalid-token`, which the tool result carries. The process holds no access beyond the token. | open |
| R-010 | compliance | An MCP host logs tool results that hold canvas text and actor ids, which may hold personal data | medium | low | Results hold only canvas data that the token may read. Actor ids carry an OIDC subject or a token id, never an email address. `docs/agent-mcp.md` states that hosts may log tool results. | accepted |
| R-011 | technical | A `waitMs` long poll holds a tool call open and the host times it out first | low | low | `waitMs` caps at 30,000 ms. The call returns at once when an event arrives. The setup page advises a `waitMs` below the host timeout. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | MCP hosts start the server as a child process with environment variables | A later row adds an HTTP transport | open |
| A-002 | One canvas per process meets agent needs, as one token binds one canvas | A later row adds a canvas argument per tool | open |

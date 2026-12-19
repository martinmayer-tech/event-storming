---
title: "Risk: Agent MCP Server"
summary: "Risks that the agent MCP server carries."
status: "active"
version: "0.8.0"
---
# Risk - Agent MCP Server

**Component:** agent-mcp
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| R-001 | The token leaks through a log or a tool result | low | high | The token goes in the `Authorization` header only. Config errors name the variable. Tests scan stdout, stderr, and every result for a sentinel token. |
| R-002 | Prompt-injected canvas text steers an agent | medium | high | Each reading tool description marks sticky text as untrusted. `docs/agent-mcp.md` tells hosts to apply their own guards. |
| R-003 | The SDK pulls `express`, `hono`, and `ajv` into the install | high | low | The stdio server never loads them. The lockfile pins the SDK. |
| R-004 | A write to stdout breaks the protocol | low | high | The `no-console` lint rule covers `src/`. `log.ts` writes to stderr. `bin.test.ts` parses every stdout line as JSON-RPC. |
| R-005 | The change buffer grows without bound | low | medium | The buffer keeps 1,000 events and reports `gap` after a drop |
| R-006 | Reconnect storms after a sync server outage | low | medium | Backoff from 1 s, doubling to 30 s, per process |
| R-007 | Tool schemas drift from `openapi.yaml` | medium | medium | Integration tests run every tool against a real sync server. `docs.test.ts` checks each route on the setup page. |
| R-008 | `zod` 4 and the SDK disagree on schema conversion | low | medium | Tests read `maxLength: 500` and the kind enum from the listed schemas |
| R-009 | A revoked token leaves the process running | medium | low | The feed stops reconnecting and `get_changes` returns `401 access-lost`. The host must restart the process. |
| R-010 | An MCP host logs tool results with sticky text | medium | medium | Outside the component. `docs/agent-mcp.md` warns about it. |
| R-011 | A wrong discovery document or a redirect sends the refresh token in clear text | low | high | The process accepts an `https` or loopback token endpoint only, and follows no redirect (ADR-0156) |

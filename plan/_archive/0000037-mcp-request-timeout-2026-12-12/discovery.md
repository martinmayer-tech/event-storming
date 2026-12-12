---
title: "Discovery - 0000037-mcp-request-timeout"
summary: "Raw findings before the self-check for a request timeout in the MCP API client."
---
# Discovery - 0000037-mcp-request-timeout

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000036 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `a7b4b8c` after PR #38 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.0`, under `max-component-version`. `agent-mcp` is at `0.16.1`.
- `createApiClient` in `src/agent-mcp/src/apiClient.ts` calls `fetch` with no `signal`. A stalled server holds a tool call open with no end.
- The token source already ends a provider call after 10 s with `AbortSignal.timeout` (`src/agent-mcp/src/tokenSource.ts`).
- A thrown `fetch` maps to `ApiError(0, "unreachable")`. `docs/agent-mcp.md` and `src/agent-mcp/docs/interface-contract.md` list that error.
- The longest REST call is a canvas import of up to 5 MiB.
- The change feed holds its own event stream and does not use this client.
- Tests: `src/agent-mcp/test/api-client.test.ts` uses a fake `fetch`.
- Constraining ADRs: ADR-0022 and ADR-0034.
- Backlog: empty.
- Repo instructions: none.

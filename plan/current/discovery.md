---
title: "Discovery - 0000102-mcp-agent-token-expiry-doc"
summary: "Raw findings before the self-check for the MCP guide agent token expiry claim."
---
# Discovery - 0000102-mcp-agent-token-expiry-doc

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000101 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #103 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.56`. e2e `0.24.4`.
- `docs/agent-mcp.md:53` says an agent token never expires.
- `src/sync-server/src/agentTokens.ts:84-85` sets a default expiry of 90 days and a maximum of 365. An expired token gets 401 `invalid-token`.
- `docs/agent-api.md` already lists token expiry as 90 days by default, 365 at most.
- A probe (hunt pass 10, `agentexpiry.mts`) made a default token. With the clock 91 days on, a call got 401 `invalid-token`.
- `src/e2e/repo/agent-doc-limits.test.ts` holds the agent doc guards (ADR-0117).
- Backlog: empty.
- Repo instructions: none.

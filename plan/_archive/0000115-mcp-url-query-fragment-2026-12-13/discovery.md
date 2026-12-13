---
title: "Discovery - 0000115-mcp-url-query-fragment"
summary: "Raw findings before the self-check for MCP base URLs with a query, fragment, or user info."
---
# Discovery - 0000115-mcp-url-query-fragment

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000114 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #116 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.69`. agent-mcp `0.16.13`.
- `src/agent-mcp/src/config.ts:43` `urlSchema` checks only the scheme and the loopback rule. It accepts a query, a fragment, and user info.
- A fragment in `EVENT_STORMING_URL` makes `ws` throw an uncaught `SyntaxError` at start. The process prints a stack trace, not the one stderr line that `docs/agent-mcp.md:51` states.
- A query in `EVENT_STORMING_URL` lands before the API path, so every tool call reaches `/` and fails with `invalid-response`.
- Node `fetch` refuses a URL with user info with a `TypeError`, so such a URL breaks every tool too.
- `EVENT_STORMING_OIDC_ISSUER` shares `urlSchema`.
- Probes: hunt pass 15, `mcp-url-fragment.sh` and `mcp-url-query.mts`.
- Backlog: empty.
- Repo instructions: none.

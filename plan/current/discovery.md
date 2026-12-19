---
title: "Discovery - 0000140-mcp-token-endpoint-check"
summary: "Raw findings before the self-check for MCP token endpoint check."
---
# Discovery - 0000140-mcp-token-endpoint-check

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000140-mcp-token-endpoint-check` at `origin/main` after PR #142 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.91`.
- `src/agent-mcp/src/config.ts` requires `https` or a loopback host for the issuer (ADR-0131).
- `src/agent-mcp/src/tokenSource.ts` then sends the refresh token to the `token_endpoint` of the discovery document, with no check.
- `fetch` also follows redirects, and a 307 answer makes it send the request body again to the new address.
- Backlog: pulled in 0000140. The other entries serve later rows.
- Repo instructions: none.

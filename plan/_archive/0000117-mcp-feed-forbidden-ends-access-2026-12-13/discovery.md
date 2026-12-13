---
title: "Discovery - 0000117-mcp-feed-forbidden-ends-access"
summary: "Raw findings before the self-check for a change feed that the server refuses with 403."
---
# Discovery - 0000117-mcp-feed-forbidden-ends-access

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000116 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #118 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.71`. agent-mcp `0.16.14`.
- `src/agent-mcp/src/changeFeed.ts:265` sends only a 401 `invalid-token` refusal to `renewOrLose`. Every other refusal retries on the backoff.
- The sync server refuses the event stream with 403 `forbidden` when a person token belongs to no member of the canvas.
- A probe (hunt pass 16, `feed403.mts`) removed a member while the feed ran. The server closed the stream with 4401, and the feed renewed and reconnected. The server refused the reconnect with 403, and the feed retried with no end.
- `get_changes` then returned empty pages, not `401 access-lost`, against `docs/agent-mcp.md:222` and ADR-0022.
- Backlog: empty.
- Repo instructions: none.

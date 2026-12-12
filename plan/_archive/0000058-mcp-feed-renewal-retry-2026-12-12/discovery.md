---
title: "Discovery - 0000058-mcp-feed-renewal-retry"
summary: "Raw findings before the self-check for the MCP change feed renewal retry fix."
---
# Discovery - 0000058-mcp-feed-renewal-retry

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000057 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `a2acf4a` after PR #59 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.12`. `agent-mcp` is at `0.16.2`.
- `tokenSource.ts` `renewOnce` returns false for any failure. A refused grant and an unreachable provider look the same.
- `changeFeed.ts` `renewOrLose` ends access after one failed renewal. `get_changes` then fails with `401 access-lost` until the process restarts.
- One network failure during a renewal therefore ends an agent's change feed for good.
- The token endpoint answers a refused refresh token with status 400 and `invalid_grant`. A fetch that throws, a timeout, or a 5xx status means the provider did not answer the grant.
- `apiClient.ts` calls `renew` after a 401 and fails the one tool call when renewal fails. The agent can call the tool again.
- Tests: `test/token-source.test.ts` and `test/token-renewal.test.ts` drive a fake `fetch` and a fake stream.
- Constraining ADRs: ADR-0034 (MCP token renewal).
- Backlog: empty.
- Repo instructions: none.

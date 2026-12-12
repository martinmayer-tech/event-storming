---
title: "Discovery - 0000078-mcp-history-before-bound"
summary: "Raw findings before the self-check for the MCP history before bound."
---
# Discovery - 0000078-mcp-history-before-bound

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000077 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #79 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.32`. agent-mcp `0.16.6`.
- `get_history` (`agent-mcp/src/tools/activity.ts:48`) takes `before` as 1 to 19 digits, with no upper bound.
- The server (`sync-server/src/canvasApi.ts:229`) refuses a `before` above 9223372036854775807 with 400 `invalid-query`.
- So the tool sends a request for `9999999999999999999`, and the agent gets a server error, not an input error.
- The tool refuses other bad input locally with no request (`activity-tools.test.ts:200`).
- The `before` parameter in `sync-server/docs/openapi.yaml:602` states the pattern but not the bound.
- Constraining ADRs: ADR-0023 (history and the activity tools).
- Backlog: empty.
- Repo instructions: none.

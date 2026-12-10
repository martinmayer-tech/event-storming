---
title: "Discovery - 0000020-long-poll-early-wake"
summary: "Raw findings for the get_changes long poll that can return before waitMs."
---
# Discovery - 0000020-long-poll-early-wake

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000019-sticky-body-cap-2026-12-10/` exists |
| Git pre-flight | `ccr-faa7b161-q4ts8j`, reset to `origin/main` (`69c3338`) after PR #17 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.13.0`
- Repo instructions (`ravintio-overrides/instructions/`): None
- Constraining ADRs: 0022 (agent MCP server) and 0024 (phases and technology notes).
- Backlog 0000020 is this row. No other open backlog entry remains.
- `wait` in `src/agent-mcp/src/changeFeed.ts:241` ends on one `setTimeout(done, waitMs)`.
- A Node timer can fire a fraction of a millisecond before `performance.now()` reaches the deadline. One 0000018 run measured 299.87 ms for a 300 ms wait.
- `src/agent-mcp/test/changes-tool.test.ts:83` expects a quiet 300 ms wait to take at least 300 ms.
- `src/agent-mcp/docs/interface-contract.md:106` says the wait lasts up to `waitMs`. It states no lower bound.

## Light self-check

- Expected behaviour: a quiet `get_changes` call with `waitMs` above 0 returns no earlier than `waitMs` after the wait starts, by the `performance.now()` clock.
- Acceptance check: a timer that fires early arms again for the rest. The 300 ms test bound stays.
- Version bump: patch, to 0.13.1. The fix changes no interface.

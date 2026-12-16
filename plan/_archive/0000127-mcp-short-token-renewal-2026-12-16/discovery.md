---
title: "Discovery - 0000127-mcp-short-token-renewal"
summary: "Raw findings before the self-check for MCP short token renewal."
---
# Discovery - 0000127-mcp-short-token-renewal

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000126 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` at `origin/main` after PR #126 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.78`. agent-mcp `0.16.15`.
- The eighth-goal code review found the defect. A probe renewed once with `expires_in: 30`, then called `current()` five times. The provider got 6 POSTs.
- `src/agent-mcp/src/tokenSource.ts:120` renews when the token has 60 s or less left. A token that lives 60 s or less always meets that test.
- ADR-0034 sets the 60 s lead and says nothing on shorter lifetimes.
- Backlog: empty.
- Repo instructions: none.

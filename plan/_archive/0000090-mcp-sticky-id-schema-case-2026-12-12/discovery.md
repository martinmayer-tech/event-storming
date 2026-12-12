---
title: "Discovery - 0000090-mcp-sticky-id-schema-case"
summary: "Raw findings before the self-check for the MCP sticky id schema case."
---
# Discovery - 0000090-mcp-sticky-id-schema-case

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000089 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #91 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.44`. agent-mcp `0.16.8`.
- `stickyIdSchema` in `schemas.ts:11` uses a regex with the `i` flag.
- The JSON Schema that `tools/list` sends holds the pattern without the flag. JSON Schema patterns carry no flags.
- So the advertised `id` pattern for `get_sticky`, `update_sticky`, and `delete_sticky` refuses upper-case hex.
- A probe (hunt pass 7, `mcpidcase.mts`) listed an upper-case sticky id. Ajv 8 refused that id against the advertised `get_sticky` schema. The SDK call itself passed.
- The agent-mcp contract says `id` matches the UUID pattern, case-insensitive (`interface-contract.md:60`).
- Constraining ADRs: ADR-0022 (MCP server), ADR-0077 (id case).
- Backlog: empty.
- Repo instructions: none.

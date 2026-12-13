---
title: "Discovery - 0000095-mcp-doc-tool-count"
summary: "Raw findings before the self-check for the MCP doc tool count."
---
# Discovery - 0000095-mcp-doc-tool-count

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000094 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #96 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.49`. agent-mcp `0.16.9`.
- `docs/agent-mcp.md:83` says "The server lists 12 tools". Its own table lists 14, and the server lists 14.
- `README.md:258` says "The 12 tools" and names no chat tool.
- `src/agent-mcp/docs/scope.md:13` lists sticky, canvas, and change tools only.
- `src/agent-mcp/docs/interface-contract.md:56` and `test-coverage.md:31` say 14.
- `test/docs.test.ts` checks that the page names each tool. No test checks a stated count.
- ADR-0035 (run 0000024) added the chat tools and raised the count to 14.
- Backlog: empty.
- Repo instructions: none.

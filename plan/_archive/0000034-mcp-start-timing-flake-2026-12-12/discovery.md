---
title: "Discovery - 0000034-mcp-start-timing-flake"
summary: "Raw findings before the self-check for the MCP start timing flake."
---
# Discovery - 0000034-mcp-start-timing-flake

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000033 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `aa73ba4` after PR #35 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.0`. `versionPolicy` is `max-component-version`. `agent-mcp` is at `0.16.0` in its `component.yml`.
- Backlog 0000034: `src/agent-mcp/test/config.test.ts:133` took 2,023 ms against a 2,000 ms limit once in CI on PR #31. The rerun passed.
- The test spawns `node --import tsx src/main.ts` and starts the clock before the spawn.
- `src/agent-mcp/src/main.ts` imports the MCP SDK, the API client, the server, and the token source as static imports. Node loads and transforms all of them before `parseConfig` runs.
- A config error therefore pays for the whole server module graph before the exit.
- Local timing of the missing-token start: about 480 to 620 ms with the `tsx` cache off, and 360 to 390 ms with it on.
- The 2 s criterion comes from 0000008 `req-001-mcp-sticky-tools` AC-3: "each exits with code 1 within 2 s".
- Constraining ADRs: ADR-0022 (run TypeScript through `tsx`) and ADR-0047 (sixth goal order).
- Backlog: 0000034 serves this row. The run pulls it in.
- Repo instructions: none.

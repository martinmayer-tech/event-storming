---
title: "Discovery - 0000048-sync-server-config-manifest"
summary: "Raw findings before the self-check for the sync-server configuration in its manifest."
---
# Discovery - 0000048-sync-server-config-manifest

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000047 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `7a3bdcd` after PR #49 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.5`, under `max-component-version`. `sync-server` is at `0.18.2`.
- The sync-server code reads 9 environment variables. `src/main.ts` reads 7, and `parseTurnConfig` in `src/iceServers.ts` reads `TURN_URLS` and `TURN_SECRET`.
- `src/sync-server/component.yml` names none of them as a contract input.
- The agent-mcp manifest lists its variables as an `Environment` input. That gives a pattern to follow.
- `src/sync-server/docs/interface-contract.md` has an Environment table with all 9. It names `src/main.ts` as the reader of the two TURN variables.
- No test keeps the manifest or the table in step with the code.
- Constraining ADRs: ADR-0015 (allowed origins) and ADR-0036 (TURN settings).
- Backlog: empty.
- Repo instructions: none.

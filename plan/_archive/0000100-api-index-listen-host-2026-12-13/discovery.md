---
title: "Discovery - 0000100-api-index-listen-host"
summary: "Raw findings before the self-check for the API index listen address."
---
# Discovery - 0000100-api-index-listen-host

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000099 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #101 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.54`. e2e `0.24.2`.
- `docs/api-index.md:35` says the server listens on `127.0.0.1:1234`.
- `src/sync-server/src/main.ts:43` passes `host: "0.0.0.0"`, and the port defaults to 1234 from `PORT`.
- The sync-server contract (`interface-contract.md:27`) states the bind address as `0.0.0.0` from `src/main.ts`.
- `docker-compose.yml:58` publishes the port on `127.0.0.1:1234` of the host (ADR-0057).
- No test checks a living-doc claim about the bind address. `src/e2e/repo/` holds the repo-wide doc guards.
- Backlog: empty.
- Repo instructions: none.

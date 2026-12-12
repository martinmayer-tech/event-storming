---
title: "Discovery - 0000033-turn-production"
summary: "Raw findings before the self-check for a production setup of the coturn voice relay."
---
# Discovery - 0000033-turn-production

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000032 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `25acfe4` after PR #33 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.23.0`. `versionPolicy` is `max-component-version`.
- The roadmap row asks coturn to take its secret, TLS certificate, and public address from deployment settings.
- `docker-compose.yml` runs `coturn/coturn:4.6` with `--no-tls`, `--no-dtls`, a default secret, and ports bound to `127.0.0.1`.
- The sync server reads `TURN_URLS` and `TURN_SECRET` and refuses a secret under 16 characters (ADR-0036).
- The browser accepts `stun:`, `turn:`, and `turns:` URLs.
- The README limits list names the gap: a public address, TLS, a blocklist of private peer ranges, and an own secret.
- `src/e2e/auth/realm.test.ts` checks the base Compose coturn service as text.
- No component manifest claims the Compose files. The e2e component tests them.
- Docker Compose v5.7.1 and the `coturn/coturn:4.6` image are present locally.
- Constraining ADRs: ADR-0036 and ADR-0042.
- Backlog: 0000034 (MCP start timing flake). It serves no voice row.
- Repo instructions: none.

---
title: "Discovery - 0000121-coturn-certificate-renewal"
summary: "Raw findings before the self-check for coturn certificate renewal."
---
# Discovery - 0000121-coturn-certificate-renewal

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000118 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #121 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.73`. e2e `0.24.6`.
- `deploy/coturn/compose.production.yml` mounts `TURN_TLS_DIR` read-only and passes `--cert` and `--pkey`.
- `README.md:213` tells the operator to run `docker compose restart coturn` after each renewal. A restart drops every relayed call.
- A probe ran `coturn/coturn:4.6` with a self-signed certificate. After a file swap with no signal, coturn kept serving the old certificate.
- After `SIGUSR2`, coturn logged "Reloading TLS certificates and keys" and served the new certificate. Live calls kept running.
- A second probe ran a sidecar from the same image in the coturn PID namespace. It compared a `sha256sum` of both files every 2 s and sent `SIGUSR2` to PID 1. coturn then served the new certificate.
- The coturn image runs as `nobody`, holds `sh`, `sleep`, and `sha256sum`, and has no `ps`.
- Backlog: empty.
- Repo instructions: none.

---
title: "Discovery - 0000147-production-rehearsal"
summary: "Raw findings before the self-check for Production rehearsal."
---
# Discovery - 0000147-production-rehearsal

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000147-production-rehearsal` at `origin/main` after PR #152 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.98`.
- coturn refused the peer with 403 in a test with two relay-only connections, also with no refused range.
- The coturn source maps the public address to the relay address before it checks the peer.
- With `--relay-ip` alone, the range 172.16.0.0/12 refused the peer. With `--allowed-peer-ip` alone, `0.0.0.0` did.
- With both settings, the two connections opened, and coturn still refused the Docker gateway.
- The image expands `$(...)` in each argument, so the container can fill in its own address.
- Backlog: pulled in 0000147. The other entries serve later rows.
- Repo instructions: none.

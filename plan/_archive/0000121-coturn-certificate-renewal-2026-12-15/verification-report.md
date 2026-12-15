# Verification Report - 0000121-coturn-certificate-renewal

## Started

- `docker compose -p probe121 -f docker-compose.yml -f deploy/coturn/compose.production.yml up -d --no-deps coturn coturn-cert-reload`, with test settings and a self-signed certificate for `before.test` in `TURN_TLS_DIR`.
- The agent tore the project down with `down -v` after the probe.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: renewed certificate served | Side effects and a TLS handshake | verified | `openssl s_client` on 5349 read `CN = before.test`. The agent replaced both files with `after.test` at 22:56:14. At 22:57:20 the handshake read `CN = after.test`. |
| REQ-001 AC-1: no restart | Container state | verified | coturn reported 0 restarts and one start time. Its log held "Reloading TLS certificates and keys". |
| REQ-001 AC-1: reload service reach | Container inspect | verified | User `nobody`, no published port, and the TLS mount read-only. The reload service logged one line. |

## Old code

- On `origin/main`, the agent swapped the files on a running coturn with no signal. The handshake kept the old certificate.
- `coturn-cert-reload.test.ts` failed both tests before U1 (RED at 22:55:13).

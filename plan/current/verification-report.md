---
title: "Verification Report - 0000042-coturn-start-argument"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000042-coturn-start-argument

## Started

- `docker compose up -d coturn` with the base file.
- The base file with `deploy/coturn/compose.production.yml`, a scratch self-signed certificate, and test values for the five settings. The agent deleted the certificate afterwards.
- A scratch Node script that sends a STUN binding request over UDP to `127.0.0.1:3478`.

## Run

1. The agent rendered both Compose configurations with `docker compose config`. Each coturn command starts with `-c` and `/dev/null`.
2. The agent started the base coturn, read its log, and sent the STUN request. Then it stopped the service.
3. The agent started coturn with the production override, read its log, and sent the STUN request. Then it removed the container.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | File test and `docker compose config` | verified | `src/e2e/deploy/coturn-start.test.ts` passed for both files. Both rendered commands start with `-c` and `/dev/null` and hold no `-n`. |
| REQ-001 AC-2 | Service start and log read | verified | The base start logged 0 `ERROR` lines and 0 `Unknown argument` or `Cannot find config file` lines. The STUN request got a binding success, type `0x0101`, with the same transaction id. The override start loaded the TLS certificate and key, logged no error, and answered the same request. |

## Remaining log lines

Both starts still log two warnings that the design puts out of scope:

- `Cannot create pid file: /var/run/turnserver.pid`. coturn then writes it to `/var/tmp`.
- `STUN CHANGE_REQUEST not supported: only one IP address is provided`.

---
title: "Verification Report - 0000033-turn-production"
summary: "Each acceptance criterion checked by running Compose and coturn with the production override."
---
# Verification Report - 0000033-turn-production

## What ran

- `docker compose config` with the base file and the override, with and without the TURN settings.
- coturn 4.6.3 from the override under the project name `verify33`, with a 1-day self-signed certificate for `turn.example.test`. The agent then stopped the container and deleted the certificate.
- `openssl s_client` against port 5349.

## Criteria

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: the override sets the production flags | Container start, then `docker inspect` and the coturn log | verified | The arguments held the secret, `--external-ip=203.0.113.10`, the realm, the certificate paths, and `--tls-listening-port=5349`. The log found both certificate files. |
| REQ-001 AC-2: the blocklist covers private ranges | coturn log | verified | coturn listed 10 "Black listing" ranges at start, matching the override |
| REQ-001 AC-3: Compose merges the override | `docker compose config coturn` | verified | coturn held ports 3478 UDP and TCP, 5349, and 49160 to 49200 UDP with no host address. The TLS folder had `read_only: true`. |
| REQ-001: TLS answers | `openssl s_client -connect 127.0.0.1:5349` | verified | TLSv1.3 with `TLS_AES_256_GCM_SHA384` and subject `CN = turn.example.test` |
| REQ-002 AC-1: every setting required | Unit run of `turn-production.test.ts` | verified by test run | The five settings use `:?`, and none uses `:-` |
| REQ-002 AC-2: a missing setting stops Compose | `docker compose config` without `TURN_SECRET`, and `down` without `TURN_URLS` | verified | Exit 1 with "required variable TURN_SECRET is missing a value". The second call named `TURN_URLS`. |

## Observation

- coturn logs "ERROR: CONFIG: Unknown argument:" with an empty value. The base Compose coturn logs the same line, so the image causes it. coturn starts and serves TLS all the same.

---
title: "ADR 0046: Production coturn through a Compose override"
summary: "A Compose override runs coturn with the deployment's secret, TLS certificate, public address, and private peer blocklist. It refuses to start without them."
status: "proposed"
component: "e2e"
version: "0.24.0"
---
# ADR-0046 - Production coturn through a Compose override

**Feature:** 0000033-turn-production
**Decided by:** agent
**Date:** 2026-12-12T02:06:59Z

## Context

ADR-0036 runs coturn in Compose for one machine: loopback ports, no TLS, and a default secret. The fifth goal asks for a setup that a shared deployment can run safely. The north star keeps coturn in Docker Compose.

## Decision

- `deploy/coturn/compose.production.yml` overrides the base file. An operator runs `docker compose -f docker-compose.yml -f deploy/coturn/compose.production.yml up -d`.
- It requires `TURN_SECRET`, `TURN_EXTERNAL_IP`, `TURN_REALM`, `TURN_TLS_DIR`, and `TURN_URLS` through `${VAR:?}`. Compose stops when one is missing.
- coturn mounts the certificate folder read-only and serves TLS on 5349. The override drops the base `--no-tls` and `--no-dtls` flags.
- coturn refuses relays to private, loopback, link-local, and shared IPv4 and IPv6 ranges.
- `!override` replaces the base loopback ports with bindings on all addresses.
- The base file stays as it is, so local voice works as today.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Change the base file with defaults | One file | A default secret or loopback port can reach production | Production must fail closed |
| A separate production Compose file | No merge rules | Duplicates every other service | Two files drift apart |
| A coturn config file template | Familiar to coturn operators | Needs a render step before start | Compose variables cover it |

## Consequences

**Positive:**
- A shared deployment runs voice with its own secret, TLS, and a peer blocklist. Compose refuses to start when a setting is missing.

**Negative:**
- The operator issues and renews the certificate outside the app.

## Related ADRs

- ADR-0036 - extends

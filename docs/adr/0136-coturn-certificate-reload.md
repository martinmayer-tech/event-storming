---
title: "ADR 0136: coturn certificate reload"
summary: "A sidecar signals coturn to reload its TLS files when they change."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0136 - coturn certificate reload

**Feature:** 0000121-coturn-certificate-renewal
**Decided by:** agent
**Date:** 2026-12-15T22:55:00Z

## Context

ADR-0046 mounts the coturn certificate from `TURN_TLS_DIR`. coturn keeps a renewed file unused until a restart, and a restart drops live calls. A probe showed that coturn 4.6 reloads both files after `SIGUSR2`.

## Decision

- The production override adds `coturn-cert-reload`. It runs the coturn image with `pid: "service:coturn"`.
- It mounts `TURN_TLS_DIR` read-only and runs as `nobody`, like coturn.
- Every 60 s it hashes both files. On a change it sends `SIGUSR2` to PID 1 and logs one line.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Restart coturn on renewal | No service | Drops live calls | The goal asks for no manual step |
| ACME client in Compose | Issues certificates too | Ties the deployment to one issuer and opens port 80 | Operators keep their own issuer |
| Sidecar with the Docker socket | Signals any container | The socket grants root on the host | Too much reach |

## Consequences

**Positive:**
- A renewal reaches coturn within 60 s, and live calls keep running.

**Negative:**
- One more container runs in production.

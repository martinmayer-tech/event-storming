---
title: "Requirement: REQ-001 - Production override"
summary: "A Compose override runs coturn with the deployment's secret, certificate, and public address."
status: "active"
version: "0.24.0"
---
# Requirement: REQ-001 - Production override

**Feature:** 0000033-turn-production
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I start Compose with a production override, so that coturn uses my secret, certificate, and public address.

## Functional Requirements
- Component: Compose, with a test in e2e.
- `deploy/coturn/compose.production.yml` replaces the coturn `command` and `ports`.
- coturn reads `--static-auth-secret`, `--external-ip`, and `--realm` from `TURN_SECRET`, `TURN_EXTERNAL_IP`, and `TURN_REALM`.
- coturn mounts `TURN_TLS_DIR` read-only at `/etc/coturn/tls` and serves TLS on 5349 with `cert.pem` and `key.pem`.
- coturn refuses relays to private, loopback, link-local, and shared IPv4 and IPv6 ranges.
- The ports 3478 UDP and TCP, 5349 TCP, and 49160 to 49200 UDP bind on all addresses.
- The sync server takes `TURN_URLS` and `TURN_SECRET` from the environment.

## Acceptance Criteria
- [ ] AC-1: The override sets the production flags
  - Given the override file
  - When the test reads the coturn command
  - Then it holds the secret, address, realm, certificate, and TLS port flags, and no `--no-tls`
- [ ] AC-2: The blocklist covers private ranges
  - Given the override file
  - When the test reads each `--denied-peer-ip` flag
  - Then the flags cover 10/8, 172.16/12, 192.168/16, 127/8, 169.254/16, 100.64/10, 0/8, `::1`, `fc00::/7`, and `fe80::/10`
- [ ] AC-3: Compose merges the override
  - Given the base and override files and every setting
  - When `docker compose config` runs
  - Then coturn holds only the public port bindings and the TLS mount, read-only

## Dependencies
- None

## Input Validation

- [ ] Input source: deployment environment variables
- [ ] Allowed character pattern: as coturn and ADR-0036 accept
- [ ] maximum length: as the sync server checks `TURN_URLS`
- [ ] Failure behaviour: see REQ-002
- [ ] Logging policy: raw value not logged

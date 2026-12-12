---
title: "Feature Brief - Production voice relay"
summary: "coturn takes its secret, TLS certificate, and public address from deployment settings, so a shared deployment runs voice safely."
status: "approved"
version: "0.24.0"
---
# Feature Brief - Production voice relay

**Feature ID:** 0000033-turn-production

## Business Goal

The fifth goal asks for a production setup of the coturn voice relay. Today Compose runs coturn on loopback, with no TLS and a default secret. A shared deployment can't run voice safely.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Production override | As an operator, I start Compose with a production override, so that coturn uses my secret, certificate, and public address | must-have | 1 |
| Safe defaults | As an operator, I get a refusal when a setting is missing, so that no default secret or open relay reaches production | must-have | 1 |

## Waves

One wave.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| Compose | `deploy/coturn/compose.production.yml` overrides the coturn and sync-server services. |
| `e2e` | A Vitest file checks the override as text. |

### Data Ownership

- No data changes. coturn keeps no state.

## Stack

No new library or image. coturn 4.6 stays.

## Scope Boundaries

### In Scope

- The override file, its required settings, TLS on 5349, and the private peer blocklist.
- A README section for operators.

### Out of Scope

- Certificate issue and renewal.
- Hosting, DNS, and firewall setup.

### Deferred

- None.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Security | No default secret in the production setup | Unit test and `docker compose config` |
| Security | Relays to private, loopback, and link-local ranges refused | Unit test on the blocklist |

## Scenario Paths

**Happy path:**

> An operator sets the TURN settings and starts Compose with the override. coturn serves TLS on 5349.

**First-run path:**

> A developer runs Compose without the override, as today.

**Error / sad path:**

> A missing setting stops Compose with a message that names it.

**Cross-session continuity:**

> coturn keeps no state, so a restart reads the same settings.

## Acceptance Criteria

- [ ] The override takes the secret, the external address, the realm, the certificate folder, and the TURN URLs from the environment.
- [ ] A missing setting stops Compose before any container starts.
- [ ] coturn listens for TLS on 5349 and refuses relays to private address ranges.

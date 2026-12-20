---
title: "ADR 0164: Production rehearsal and relay address"
summary: "One command runs the production stack on one machine, and coturn relays between two people who both need the relay."
status: "proposed"
component: "e2e"
version: "0.1.0"
---
# ADR-0164 - Production rehearsal and relay address

**Feature:** 0000147-production-rehearsal
**Decided by:** agent
**Date:** 2026-12-20T05:57:03Z

## Context

No test ran the production settings as a whole. The first rehearsal found that two people who both need the relay heard nothing. `--listening-ip=0.0.0.0` made coturn use `0.0.0.0` as its relay address. coturn maps its public address to that relay address. It always refuses `0.0.0.0` as a peer. The address of its container lies in a range that ADR-0153 refuses too.

## Decision

- The production file sets `--relay-ip` to the address of the coturn container, and `--allowed-peer-ip` allows that one address.
- Every refused range of ADR-0153 stays, so no other private address opens.
- `pnpm rehearse` runs the production Compose files with a TLS proxy and its own Keycloak. Two browsers then sign in, edit, and talk over the relay only.
- CI runs the rehearsal on each pull request.
- The rehearsal tests no public network, no public DNS, and no certificate of a public authority.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Rent a public server | Tests the real network | It costs money and needs a domain and an account | The human chose a local rehearsal |
| Run coturn on the host network | No address mapping | It opens every port of the host to coturn | The bridge keeps the host apart |
| Allow the whole Docker range | One line | Clients could reach the database network | Only one address needs to open |

## Consequences

**Positive:**
- Two people behind strict firewalls hear each other.
- A change that breaks the production stack fails CI.

**Negative:**
- CI takes a few minutes longer.
- A Docker VM with 2 GiB, shared with other containers, is too small for the rehearsal. On 2026-12-20 the stack never started on the Mac of the human, and it passed in CI.
- A client can send relay traffic to the ports of the coturn container, which are public anyway.

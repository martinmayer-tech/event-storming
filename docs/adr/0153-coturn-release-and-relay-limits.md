---
title: "ADR 0153: coturn release and relay limits"
summary: "Both Compose files run coturn 4.19.2. Production blocks every special-purpose range and sets relay quotas."
status: "accepted"
component: "deploy"
version: "0.1.0"
---
# ADR-0153 - coturn release and relay limits

**Feature:** 0000137-coturn-upgrade
**Decided by:** agent
**Date:** 2026-12-19T22:18:25Z

## Context

Compose pinned coturn 4.6 (ADR-0036, ADR-0057). Upstream has since fixed several ways around the peer blocklist. The list also missed some reserved ranges, and no quota stopped one person from taking all 41 relay ports.

## Decision

- Both files pin `coturn/coturn:4.19.2`, the full release number, so a pull never changes the relay by surprise.
- Both files drop `--no-cli`, and the local file drops `--no-dtls`. Release 4.19.2 turns the command line and DTLS off by default.
- The production command blocks the reserved ranges in the IANA special-purpose registries.
- The list names `::1` and no wider range at `::`. coturn reads such a range as every IPv4 address and then refuses all voice.
- `--user-quota=12` covers six links on two TURN URLs. `--total-quota=40` fits the 41 relay ports.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Pin `coturn/coturn:4` | New fixes arrive with a pull | A pull can also bring a removed option and stop voice | 4.19.2 itself removed one |
| Allow only known peers | Strongest rule | A browser peer can have any public address | It would stop real calls |
| Leave the quota to the firewall | No change | A firewall cannot tell people apart | The relay knows the person |

## Consequences

**Positive:**
- The published bypasses of the blocklist no longer apply.
- One person can no longer take every relay port.

**Negative:**
- An operator must watch for new coturn releases.
- At most three people can hold a full set of 12 relays at once.

---
title: "ADR 0168: OVHcloud server"
summary: "Terraform orders one OVHcloud server in the UK, and a script on the server closes it and installs Docker."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0168 - OVHcloud server

**Feature:** 0000151-ovhcloud-server
**Decided by:** agent
**Date:** 2026-12-20T13:33:15Z

## Context

The human chose OVHcloud, whose 4 GB server in the UK costs 3.90 pounds a month before VAT. The OVHcloud provider for Terraform has no first-boot script. It can install an SSH key only with an image id, which OVHcloud gives after the order.

## Decision

- `deploy/ovh` orders the smallest 2027 server in the UK by the month, with Ubuntu 24.04. It also makes the DNS records when OVHcloud holds the zone.
- Terraform never replaces or deletes the server, because that would cancel it with every canvas on it.
- `deploy/server/prepare.sh` installs Docker, refuses SSH passwords, sets the firewall, and adds swap. It suits any Ubuntu server.
- The script stops before any change when the person has no SSH key on the server.
- The AWS files stay as an alternative.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| The network firewall of OVHcloud | It drops packets before the server | It keeps no state, so it needs rules for every reply | `ufw` keeps state, and Docker opens only the ports of the app |
| An order on the website only | No API key | No record of what exists | The guide offers it, and the script works the same way |
| Remove the AWS files | Less to maintain | The human may want a second provider | CI checks them at no cost |

## Consequences

**Positive:**
- The server costs a fraction of the one on AWS.
- The same script prepares a server of any provider.

**Negative:**
- A person must sign in once with a password that OVHcloud sends.
- The API key can order and pay, so the guide asks the person to delete it afterwards.
- No test has ordered a real server.

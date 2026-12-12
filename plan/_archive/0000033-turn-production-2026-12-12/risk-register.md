---
title: "Risk Register - Production voice relay"
summary: "Technical, operational, security, and compliance risks of the production coturn setup with their mitigations."
status: "active"
version: "0.24.0"
---
# Risk Register - Production voice relay

**Feature:** 0000033-turn-production
**Version:** 0.24.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A gap in the peer blocklist lets the relay reach an internal host | low | high | The list covers every private, loopback, link-local, and shared range. REQ-001 AC-2 checks it. | open |
| R-002 | security | A default secret reaches production | low | high | Every setting uses `:?`. REQ-002 checks it. | open |
| R-003 | technical | Base and override port lists merge and clash | medium | medium | `!override` replaces the base list. REQ-001 AC-3 checks the merged config. | open |
| R-004 | operational | An expired certificate stops TLS | medium | medium | The README tells the operator to renew and restart coturn | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The host has a public IPv4 address and a certificate for the TURN host name. Likelihood medium. | The operator needs a separate setup | open |

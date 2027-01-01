---
title: "Scope - A board invite sends an email"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.1.0"
---
# Scope - A board invite sends an email

**Feature:** 0000228-board-invite-email
**Version:** 0.62.0

## In Scope

- The `guest` team role and its limits (REQ-001, ADR-0231).
- Invite delivery to new and existing addresses, with the mail-off and mail-fail cases (REQ-002, REQ-003, ADR-0232).
- The `delivery` answer, the resend route, and the Share panel text (REQ-004).
- Agent editor tokens invite with guest-only rules (REQ-005).
- Promotion of a guest on the Team page (REQ-006).
- The server guide, both realm files, and `team-setup.sh` (REQ-007).

## Out of Scope

- An MCP tool for invites
- Self-registration. The realm keeps `registrationAllowed: false`
- Running anything on the live server, which only the human reaches

## Deferred

- A stored mail outcome on the invite row. Nothing blocks on it, because **Send email again** covers a lost status.

---
title: "ADR 0176: Owner email change"
summary: "A new email address for an Owner waits three days, and a link to the old address can block it."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0176 - Owner email change

**Feature:** 0000161-owner-email-change
**Decided by:** the human, with the agent
**Date:** 2026-12-26T17:40:00Z

## Context

ADR-0174 stops an Owner from editing another Owner. The human wanted an Owner to change another Owner's name and email after all. The Owner whose address changes must hear about it at the old address, and must be able to block the change. Someone who takes over an Owner's address could otherwise take over the account.

## Decision

- An Owner changes another Owner's name at once. A role change still answers 403.
- A new address for any Owner waits. That covers an Owner's own address too. PATCH answers 202 with the new address and the time it applies.
- The server keeps one pending change for each person in a `pending_email_changes` table. A new request replaces the old one.
- The server emails the old address. The email names who asked, the new address, and when it applies. It holds a block link.
- The link carries a random token. The server stores only its SHA-256 hash and compares hashes in constant time.
- `POST /api/v1/team/email-change/block` takes the token with no sign-in. The page at `/team/block-email-change` sends it.
- A timer applies each change three days after the request. The person then confirms the new address as before (ADR-0173).

## Alternatives Considered

- Ask the old address to approve the change. An Owner who lost that mailbox could then never change it.
- Apply the change at once and send a notice. A notice can't undo a takeover that already happened.

## Consequences

- An Owner's new address takes three days. The team page shows the date on the row.
- If the mail fails, the change still waits. The answer carries `mailSent: false`, so the Owner who asked can tell the other Owner.
- Admins and Members change address at once, as before.

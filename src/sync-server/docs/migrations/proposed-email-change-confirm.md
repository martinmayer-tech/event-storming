---
title: "Migration proposal: email change confirmation"
summary: "Adds the confirm token hash and the confirmation time to pending_email_changes. Additive and non-destructive."
status: "proposed"
version: "0.13.0"
---
# Migration proposal - email change confirmation

**Component:** sync-server
**Feature:** 0000166-account-page
**Migration ID:** M-010
**Schema version:** 0.12.0 to 0.13.0
**Destructive:** no
**Decision:** ADR-0182, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/009_email_change_confirm.sql` adds two nullable columns to `pending_email_changes`:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| confirm_token_hash | text | yes | none | Unique |
| confirmed_at | timestamptz | yes | none | none |

A person's own email change stores the SHA-256 hash of the token in the link to the new address. The confirm route sets `confirmed_at`. The timer applies such a change only once `confirmed_at` holds a time. A row with no hash needs no confirmation, so every row from before the change behaves as before.

The change drops nothing and renames nothing. It needs no human approval, because it only adds columns.

## Rollback

The rollback drops the two columns. A waiting change that needed a confirmation would then apply at its time without one, so the rollback first marks those rows `blocked`. A rollback is destructive, so it needs human approval.

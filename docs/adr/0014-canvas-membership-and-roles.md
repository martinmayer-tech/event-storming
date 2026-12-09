---
title: "ADR 0014: Canvas membership and roles"
summary: "The sync server owns canvas ownership, membership, and invites in three new PostgreSQL tables. The first signed-in opener claims a canvas, and viewers connect read-only."
status: "proposed"
component: "sync-server"
version: "0.5.0"
---
# ADR-0014 - Canvas membership and roles

**Feature:** 0000005-human-auth
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-09T05:55:00Z

## Context

The north star asks for access control on every canvas. A facilitator who opens a new canvas needs to control who joins it. Canvases from row 0000004 already exist in `canvas_documents` and have no owner.

ADR-0011 gives the sync server the database and its migrations. CLAUDE.md lets one component own each piece of data. A person may change the email address on an account, but the OIDC `sub` claim stays stable.

## Decision

- A canvas has three roles: `owner`, `editor`, and `viewer`. Each canvas has exactly one owner.
- The owner reads, writes, and shares. An editor reads and writes. A viewer reads only.
- The sync server owns three new tables in migration `002`. The migration only adds tables.
  - `canvases`: `canvas_id text primary key`, `owner_subject text not null`, `created_at timestamptz not null default now()`.
  - `canvas_members`: `canvas_id`, `subject`, `email`, `role`, `added_at`. The primary key spans `canvas_id` and `subject`. The `subject` column holds the token's `sub` claim.
  - `canvas_invites`: `canvas_id`, `email`, `role`, `invited_by`, `invited_at`. The primary key spans `canvas_id` and lower-case `email`.
- Both child tables reference `canvases` with `on delete cascade`. A check constraint limits `role` to the allowed values.
- On connect, the server reads the caller's membership with one primary-key lookup on `canvas_id` and `subject`.
- An unclaimed canvas id goes to its first signed-in opener. `INSERT ... ON CONFLICT DO NOTHING` writes the `canvases` row, and the owner row follows in the same transaction.
- A canvas from row 0000004 has no `canvases` row, so its first signed-in opener claims it the same way.
- An invite names an email address and a role. It turns into membership when a user with that email opens the canvas.
- The server accepts an invite only when the token carries `email_verified: true`. It then deletes the invite in the same transaction.
- A member whose role says `viewer` connects with `connectionConfig.readOnly` set. Hocuspocus then drops each document update from that connection.
- A role change or a removal closes the member's open connections on that canvas. The client reconnects and gets the new role, or a refusal.
- A refused connection logs a JSON line with the reason `forbidden`. Each membership change logs a JSON line with the event, the canvas id, and the actor.
- With `SYNC_STORAGE=memory` the server keeps membership in a memory store behind the same interface.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| An explicit create endpoint before first open | A clear moment of creation | The `/` route and every test need an extra call | Canvas ids already come from random UUIDs, so a claim by first open suffices |
| Legacy canvases stay open to everyone | No claim needed | Breaks the access goal for old data | The north star wants control on every canvas |
| Membership keyed by email | Matches the share form | An email change breaks access, and some tokens carry no email | `sub` stays stable. Email serves only to match an invite. |
| Accept invites for unverified email | Fewer steps for testers | Anyone could register the invited address | An invite would reach the wrong account |
| Role checks on each sync message | Fine-grained control | Needs a Yjs update parser on the hot path | `readOnly` blocks every viewer write. Row 0000007 adds update validation. |
| A separate access service | Clear split | A new deployable and a network hop per connection | The sync server already holds the database |

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | Adds migration `002`, the membership store, the claim, and the role checks |
| canvas-web | Shows a read-only canvas to viewers and an access message to non-members |
| e2e | Signs in two users and checks owner, editor, viewer, and non-member paths |

## Consequences

**Positive:**
- Each canvas has an owner who controls access.
- Viewers cannot change a canvas, since the server enforces it.
- Old canvases keep their content and gain an owner.

**Negative:**
- Whoever opens an old canvas first owns it, even if another person created it.
- The schema now holds email addresses, which counts as personal data.
- A role change interrupts the member's session for one reconnect.

**Risks:**
- A shared old canvas link reaches the wrong person first. Random UUID ids keep this unlikely.
- A missing index slows each connection. The primary key on `canvas_id` and `subject` serves the lookup, so migration `002` needs no extra index.

## Related ADRs

- ADR-0003 - depends-on
- ADR-0011 - extends
- ADR-0013 - depends-on
- ADR-0015 - related-to

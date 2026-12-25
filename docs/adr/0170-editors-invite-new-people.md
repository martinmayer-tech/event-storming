---
title: "ADR 0170: Editors invite new people"
summary: "An editor of a board invites an email that is new to the board. Only the owner changes roles, withdraws invites, and removes members."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0170 - Editors invite new people

**Feature:** 0000154-editor-invites
**Decided by:** agent
**Date:** 2026-12-25T09:31:48Z

## Context

The human wants editors to invite other people as editor or viewer. The owner alone controls the board, so only the owner changes a role or removes anyone. The invite route also changes the role of a member whose email matches (ADR-0084). An editor must not reach that path.

## Decision

- An editor calls `PUT /api/v1/canvases/{canvasId}/invites/{email}` with the role `editor` or `viewer`.
- For an editor, `putInvite` runs in a new-only mode. An email that matches a member or a pending invite answers 409 `already-shared`, and nothing changes.
- The store makes this check inside the transaction that inserts the invite.
- A viewer's invite answers 403 `not-editor`. Withdraw and remove stay owner only, with 403 `not-owner`.
- The **Share** panel shows the invite form to the owner and to editors.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Editors also change roles | One rule for every editor | An editor could demote another editor | The human gave role changes to the owner |
| A separate invite route for editors | The owner route stays as it was | Two routes for one action | The role of the caller already decides the mode |

## Consequences

**Positive:**
- An editor brings people in without the owner.
- The owner still controls every role on the board.

**Negative:**
- An editor can't resend an invite with another role. The owner does that.

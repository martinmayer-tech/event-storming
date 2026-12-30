---
title: "ADR 0211: Agent token status, rotation, and renewal, and the close of the smooth UI entry"
summary: "The token lists show active and recently expired tokens with a status. Rotate and Regenerate give a token a new secret on the same row, for board and team tokens alike. The smooth UI entry 0000152 closes on the eighteenth goal's work."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0211 - Agent token status, rotation, and renewal, and the close of the smooth UI entry

**Decided by:** agent. The human set the twentieth goal on 2026-12-30: clear the full backlog. The human asked for bundles 5 and 6 to ship together. The agent chose the design.
**Date:** 2026-12-30

## Context

The token stores listed only active tokens that nobody revoked (ADR-0019, ADR-0194). An expired token left the Share panel and the **Agent tokens** page. Its agent then failed with `401 invalid-token`, and nothing in the app said why. An active token offered **Revoke** and nothing else, so a fresh secret meant a revoke and a new issue. Backlog entry 0000201 asked to show every token's status and expiry date. It also asked to regenerate an expired token and rotate an active one, for board and team tokens alike.

Backlog entry 0000152 asked for a canvas UI as smooth as Miro. The eighteenth goal built that work, so this bundle checked each point again before closing the entry.

## Decision

### Status and the lists

- `list` and `listAll` return active tokens and tokens that expired in the last 90 days. Each carries `status`, either `active` or `expired`. A revoked token never shows.
- The board route `GET /agent-tokens`, the board's `GET /team-tokens`, and the team route `GET /api/v1/team/agent-tokens` all send `status`.
- The app shows three states. A token reads **Expiring soon** for its last 48 hours. The server's `expired` wins over the page clock.
- The Share panel keeps its detail line, such as "Editor · token ends in 20 days · 2027-01-30". An expired token reads "token expired" with the date it ended. The **Agent tokens** page adds a **Status** column and reads "Expired 27 December 2026".
- A status shows as a badge with its name, so the text tells the state as well as the colour.

### Rotate and Regenerate

- One store call, `renew`, serves both. It replaces the secret hash and the expiry on the same row. The id, name, role, scope, issuer, issue time, and boards stay.
- The old secret stops at once, and the server closes its open connections on each board of the token. The new secret leaves once in the answer, and the store keeps only its hash.
- `POST /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}/rotate` serves the board owner. `POST /api/v1/team/agent-tokens/{tokenId}/rotate` serves team Owners and Admins, for tokens of either scope.
- The body takes at most one expiry field, as an issue does, and the default stays 7 days (ADR-0197). Anything else gets 400 `invalid-body`.
- A regenerate brings a token back into the active count, so a full board or team gets 409 `token-limit`. A rotate of an active token leaves the count alone.
- A revoked token gets 404 `token-not-found`, as does a token of another board on the board route.
- Logs name the token id and whether it had expired, never a secret or a hash.

### Remove

- A revoke now ends an expired token too, so a person can clear it from the list. The app calls this **Remove** on an expired token and **Revoke** on an active one.
- A person's removal from the team ends their expired tokens as well (ADR-0169), so nobody can regenerate a token of someone who left.

### The app

- An active token offers **Rotate** and **Revoke**. An expired token offers **Regenerate** and **Remove**. Both places use the same names and rules.
- Rotate and Regenerate open a small form that names the token, explains the effect, and asks for the expiry. Escape closes the form and not the dialog around it.
- The new secret shows once in the same box as a new token. The page names it a board token or a team token.

### 0000152: the smooth UI entry closes

Each point of the entry holds in the app as it stands:

- The board fills the window, with a floating rail, a slim top bar, a panel dock, and side panels (ADR-0183, ADR-0186).
- People add and write stickies on the board itself. **Tab** adds the next sticky to the right, **Shift+Tab** to the left, and **Enter** below (ADR-0184).
- Canvases carry a name, the tab title reads that name, and the home page lists the canvases a person can open (ADR-0181).
- The sticky colours, shapes, and every feature stayed, under the axe-core checks and the performance gate (ADR-0027, ADR-0179).

The **Stickies** panel keeps its edit form with X and Y fields. It serves the keyboard path of ADR-0025 and the no-WebGL fallback of ADR-0184. That form starts closed and is no longer the way to add or edit a sticky, so this bundle builds no new code for 0000152.

## Alternatives

- A new token row on each renewal would keep a clean audit trail per secret. It would need the boards of a team token copied, and the author name of an agent would change on the board.
- A separate collapsed group for revoked tokens would show the full history. The entry allowed either, and a revoke is a deliberate end, so revoked tokens stay out.
- Expired tokens listed forever would never vanish by surprise. The lists would grow without bound, so a 90-day window holds them, and **Remove** clears one sooner.
- A Rotate that keeps the old expiry would need no choice. A person who rotates often wants a new lifetime too, so the form asks.
- The Stickies panel form could hide X and Y behind a disclosure. A dozen end-to-end specs read and set those fields, and the form already starts closed, so the change would cost much and give little.

## Consequences

- A person sees why an agent stopped, and brings it back with one action and a copy into the agent's settings.
- A rotate stops the old secret at once, so an agent with the old secret drops until someone updates it.
- The issue time of a token no longer marks the issue of its current secret. Logs record each renewal.
- An expired token stays visible for 90 days unless someone removes it.

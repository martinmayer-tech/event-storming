---
title: "Scope: Canvas Web"
summary: "What the canvas page covers in this feature."
status: "active"
version: "0.7.0"
---
# Scope - Canvas Web

**Component:** canvas-web

## In Scope

- Render one canvas with PixiJS.
- Add, edit, move, and delete stickies of eight kinds through `board-model` (row 2).
- Show the link state and the count of unsynced changes (row 6).
- Renew the token before each connect, and reconnect within 5 s (row 6).
- Keep a local copy of each canvas in IndexedDB, and clear it on sign-out and on a `forbidden` refusal (row 6).
- Mirror stickies in an accessible list.
- Pan and zoom with culling and level of detail (row 3).
- Export and import the canvas as JSON (row 4).
- Sign-in, silent renewal, and sign-out through OpenID Connect (row 5).
- Access messages, the viewer interface, and the **Share** panel (row 5).
- The **Agents** section of the **Share** panel for the owner: list, issue, and revoke agent tokens (row 7).
- The reload prompt after the server refuses an update with `invalid-update` (row 7).

## Out of Scope

- Presence and history (roadmap row 9).
- A shared or saved view.
- Invitation emails and ownership transfer.
- Sign-in while the identity provider is unreachable. A page needs a valid stored token before it reads a local copy.
- A service worker that serves the page with no network.
- Encryption of local copies at rest.

## Deferred

- Eviction of stale local copies by age or size. A copy stays until sign-out or a `forbidden` refusal.

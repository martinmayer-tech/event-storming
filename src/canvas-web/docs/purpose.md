---
title: "Purpose: Canvas Web"
summary: "Why the canvas page exists and what it does."
status: "active"
version: "0.7.0"
---
# Purpose - Canvas Web

**Component:** canvas-web
**Type:** microfrontend (React 19, Vite, and PixiJS 8)
**Feature:** 0000006-sync-resilience

## Summary

Canvas Web signs a person in, then renders and edits one canvas in the browser. It is the human client of the sync server. Editing continues through a lost link, and unsynced edits survive a reload.

## Responsibilities

- Sign the visitor in through OpenID Connect with the code flow and PKCE, and renew the token silently (ADR-0013).
- Show the signed-in user and a **Sign out** button.
- Open the canvas named in the URL path `/c/{canvasId}`, with a renewed access token on each connect (ADR-0016).
- Draw each sticky with PixiJS as a coloured rectangle with its text (ADR-0002).
- Mirror every sticky in a DOM list with the label "Stickies".
- Pan and zoom a local view, hide stickies outside it, and hide text below 50% zoom (ADR-0008).
- Add stickies through `board-model`.
- Show the link state as "Connected", "Reconnecting", or "Offline", with the count of unsynced changes (ADR-0016).
- Reconnect within 5 s of a lost link, and at once on the browser `online` event.
- Keep a local copy of each canvas in IndexedDB. Clear it on sign-out and on a `forbidden` refusal (ADR-0017).
- Show an access message when the sync server refuses the connection.
- Show a "View only" badge to a viewer, and offer a viewer no edit, import, or drag (ADR-0014).
- Show the **Share** panel. The owner invites, withdraws invites, and removes members. Editors invite new people (ADR-0170). Viewers see the list (ADR-0015).
- Serve the team page at `/team`, where Owners and Admins manage people. Show the **Team** link in the user menu to them only (ADR-0171).
- Show the owner the **Agents** section of the **Share** panel, to issue, list, and revoke agent tokens (ADR-0019).
- Stop syncing and show a reload prompt when the sync server refuses an update with `invalid-update` (ADR-0020).

## Not Responsible For

- Owning canonical canvas data. `sync-server` owns every canvas document.
- Server-side checks. The sync server enforces every role, whatever the page shows.
- User accounts and passwords. Keycloak owns them.

## Data Ownership

Canvas Web owns the local copies of canvases in browser IndexedDB, one database per subject and canvas. Each copy holds the Yjs updates and the last known role. `sync-server` keeps the canonical document, and a reconnect merges the copy into it. Canvas Web changes a document only through `board-model` functions. The data contract is in `data-contract.md`.

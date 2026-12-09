---
title: "Purpose: Canvas Web"
summary: "Why the canvas page exists and what it does."
status: "active"
version: "0.5.0"
---
# Purpose - Canvas Web

**Component:** canvas-web
**Type:** microfrontend (React 19, Vite, and PixiJS 8)
**Feature:** 0000005-human-auth

## Summary

Canvas Web signs a person in, then renders and edits one canvas in the browser. It is the human client of the sync server.

## Responsibilities

- Sign the visitor in through OpenID Connect with the code flow and PKCE, and renew the token silently (ADR-0013).
- Show the signed-in user and a **Sign out** button.
- Open the canvas named in the URL path `/c/{canvasId}`, with the access token as the provider `token`.
- Draw each sticky with PixiJS as a coloured rectangle with its text (ADR-0002).
- Mirror every sticky in a DOM list with the label "Stickies".
- Pan and zoom a local view, hide stickies outside it, and hide text below 50% zoom (ADR-0008).
- Add stickies through `board-model`.
- Show the connection status as "Connected" or "Disconnected".
- Show an access message when the sync server refuses the connection.
- Show a "View only" badge to a viewer, and offer a viewer no edit, import, or drag (ADR-0014).
- Show the **Share** panel. The owner invites, withdraws invites, and removes members. Other members see the list (ADR-0015).

## Not Responsible For

- Owning canvas data. `sync-server` owns every canvas document.
- Server-side checks. The sync server enforces every role, whatever the page shows.
- User accounts and passwords. Keycloak owns them.

## Data Ownership

Canvas Web owns no data. It holds a local Yjs copy of one canvas document and changes it only through `board-model` functions. It has no data contract.

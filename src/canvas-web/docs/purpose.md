---
title: "Purpose: Canvas Web"
summary: "Why the canvas page exists and what it does."
status: "active"
version: "0.3.0"
---
# Purpose - Canvas Web

**Component:** canvas-web
**Type:** microfrontend (React 19, Vite, and PixiJS 8)
**Feature:** 0000001-walking-skeleton

## Summary

Canvas Web renders and edits one canvas in the browser. It is the human client of the sync server.

## Responsibilities

- Open the canvas named in the URL path `/c/{canvasId}`.
- Draw each sticky with PixiJS as a coloured rectangle with its text (ADR-0002).
- Mirror every sticky in a DOM list with the label "Stickies".
- Pan and zoom a local view, hide stickies outside it, and hide text below 50% zoom (ADR-0008).
- Add stickies through `board-model`.
- Show the connection status as "Connected" or "Disconnected".

## Not Responsible For

- Owning canvas data. `sync-server` owns every canvas document.
- Server-side checks.
- Sign-in.

## Data Ownership

Canvas Web owns no data. It holds a local Yjs copy of one canvas document and changes it only through `board-model` functions. It has no data contract.

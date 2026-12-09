---
title: "Requirement: REQ-005 - Viewer read-only"
summary: "A viewer sees the canvas live but cannot change it."
status: "active"
version: "0.5.0"
---
# Requirement: REQ-005 - Viewer read-only

**Feature:** 0000005-human-auth
**Source:** US-003
**Priority:** must-have

## User Story

As an owner, I share a canvas by email as editor or viewer and remove a member, so that I choose who edits.

## Functional Requirements
- Components: sync-server for the read-only connection, and canvas-web for the viewer interface.
- `onAuthenticate` sets `connectionConfig.readOnly = true` for a viewer. Hocuspocus then drops the viewer's document updates.
- canvas-web learns read-only access from the `readonly` scope that Hocuspocus reports on authentication. It reads the caller's role from `GET .../members`.
- canvas-web hides or disables create, edit, move, delete, and import for a viewer.
- canvas-web shows a "View only" badge to a viewer. Export stays available.
- A viewer still sees changes from other members live.
- Test: Vitest integration tests send updates from a viewer client. Playwright opens a shared canvas as a viewer through Keycloak.

## Acceptance Criteria
- [ ] AC-1: The server drops viewer updates
  - Given a canvas with an owner and a viewer, both connected
  - When the viewer's client sends a document update that adds a sticky
  - Then the server keeps the document without that sticky
  - And the owner's client never receives the sticky
- [ ] AC-2: The viewer interface offers no edits
  - Given a viewer who opens a shared canvas in canvas-web
  - When the canvas loads
  - Then canvas-web shows the "View only" badge
  - And the create, edit, move, delete, and import controls offer no action
- [ ] AC-3: A viewer exports and follows changes
  - Given a viewer and an owner on the same canvas
  - When the owner adds a sticky and the viewer selects export
  - Then the viewer sees the new sticky
  - And the exported JSON holds that sticky

## Dependencies
- REQ-003 for the stored role
- REQ-004 for the viewer invite
- 0000004-persistence-export: the JSON export

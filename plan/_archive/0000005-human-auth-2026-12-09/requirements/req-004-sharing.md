---
title: "Requirement: REQ-004 - Sharing"
summary: "An owner invites people by email as editor or viewer, changes roles, and removes members."
status: "active"
version: "0.5.0"
---
# Requirement: REQ-004 - Sharing

**Feature:** 0000005-human-auth
**Source:** US-003
**Priority:** must-have

## User Story

As an owner, I share a canvas by email as editor or viewer and remove a member, so that I choose who edits.

## Functional Requirements
- Components: sync-server for the REST API, and canvas-web for the **Share** panel.
- The sync server serves the REST API under `/api/v1` through `onRequest`. Each call needs a bearer access token, checked as in REQ-002.
- `GET /api/v1/canvases/{canvasId}/members`: any member reads the members and the pending invites.
- `PUT /api/v1/canvases/{canvasId}/invites/{email}` with body `{"role":"editor"|"viewer"}`: the owner invites an email. If the email already belongs to a member, the call changes that member's role.
- `DELETE /api/v1/canvases/{canvasId}/invites/{email}`: the owner withdraws an invite.
- `DELETE /api/v1/canvases/{canvasId}/members/{subject}`: the owner removes a member. The server refuses removal of the owner.
- Status codes:
  - 400 for invalid input
  - 401 for a missing or bad token
  - 403 for a non-owner or non-member
  - 404 for an unknown canvas, invite, or member
  - 409 for a change to the owner
  - 500 for a store failure
- An invite turns into membership when a user opens the canvas with a matching email and `email_verified: true`. The server then deletes the invite.
- A role change or a removal closes that member's open connections within 1 s.
- canvas-web shows a **Share** panel to every member. It lists members and pending invites.
- The owner also gets an email field, a role select, an **Invite** button, **Remove** for each member, and **Withdraw** for each invite.
- The sync server logs one JSON line per membership change, such as `invite-added` and `member-removed`.
- An OpenAPI 3.1 spec under `src/sync-server/docs/` describes the four endpoints.
- Test: Vitest integration tests call the API with locally signed tokens. Playwright shares a canvas between two test users through Keycloak.

## Acceptance Criteria
- [ ] AC-1: An invite becomes membership
  - Given an owner and a test user with a verified email
  - When the owner invites that email as editor in the **Share** panel and the user opens the canvas
  - Then the user edits the canvas live with the owner
  - And the member list shows the user as editor with no pending invite
- [ ] AC-2: Removal closes the connection
  - Given an editor with the canvas open
  - When the owner selects **Remove** for that editor
  - Then the server closes the editor's connection within 1 s
  - And a reconnect attempt receives reason `forbidden`
- [ ] AC-3: The API refuses bad calls
  - Given a canvas with an owner and an editor
  - When the editor calls `PUT .../invites/{email}`, a caller sends no token, and the owner sends role `admin`
  - Then the API answers 403, 401, and 400
  - And a call for an unknown canvas id answers 404

## Dependencies
- REQ-002 for the token check
- REQ-003 for the membership tables and the owner
- REQ-005 applies the viewer role on the connection

## Input Validation

- [ ] Input source: the `canvasId`, `email`, and `subject` path segments, and the JSON request body
- [ ] Allowed character pattern: canvas id `[a-z0-9-]`, a single `@` in the email, role `editor` or `viewer` only. SQL takes every value as a parameter.
- [ ] maximum length: canvas id 64, email 254, subject 255 characters, and a request body of 4096 bytes
- [ ] Failure behaviour: answer 400 with a JSON error body and change nothing
- [ ] Logging policy: the log shows the canvas id, the actor subject, and the event. It never shows an email address or a token.

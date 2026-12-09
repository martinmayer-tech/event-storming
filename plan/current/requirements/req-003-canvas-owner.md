---
title: "Requirement: REQ-003 - Canvas owner"
summary: "The first signed-in user who opens a canvas owns it, and the server refuses a non-member."
status: "active"
version: "0.5.0"
---
# Requirement: REQ-003 - Canvas owner

**Feature:** 0000005-human-auth
**Source:** US-002
**Priority:** must-have

## User Story

As a facilitator, I become the owner of a canvas I open first, so that I control who joins it.

## Functional Requirements
- Component: sync-server, with access messages in canvas-web.
- Migration `002_canvas_access.sql` adds three tables. It only adds, and changes no existing table.
  - `canvases (canvas_id text primary key, owner_subject text not null, created_at timestamptz not null default now())`
  - `canvas_members (canvas_id text, subject text, email text, role text check (role in ('owner','editor','viewer')), added_at timestamptz not null default now(), primary key (canvas_id, subject))`
  - `canvas_invites (canvas_id text, email text, role text check (role in ('editor','viewer')), invited_by text, invited_at timestamptz not null default now(), primary key (canvas_id, email))`
- The first signed-in user who opens an unclaimed canvas id becomes its owner. The claim writes a `canvases` row and an `owner` row in `canvas_members`.
- `INSERT ... ON CONFLICT DO NOTHING` decides a race between two first openers. The loser reads the stored owner.
- The server refuses a signed-in non-member with reason `forbidden` and logs `{"event":"rejected","reason":"forbidden"}`.
- canvas-web shows an access message when the server refuses with `forbidden`.
- A memory store backs `SYNC_STORAGE=memory` with the same interface and the same claim rule.
- The server logs one JSON line per membership change, such as `canvas-claimed`.
- Test: Vitest integration tests run against PostgreSQL 16 and against the memory store. Playwright covers the access message through Keycloak.

## Acceptance Criteria
- [ ] AC-1: The first opener becomes the owner
  - Given an unclaimed canvas id and two signed-in users who open it at the same moment
  - When both connections reach `onAuthenticate`
  - Then exactly one user owns the canvas
  - And the other user receives reason `forbidden`
- [ ] AC-2: The server refuses a non-member
  - Given a canvas owned by user A
  - When signed-in user B, with no membership and no invite, opens it
  - Then the server refuses the connection with reason `forbidden`
  - And canvas-web shows the access message to user B
- [ ] AC-3: Membership survives a restart
  - Given a canvas with an owner and an editor on a server that uses PostgreSQL
  - When the server stops and starts again on the same database
  - Then the owner and the editor open the canvas
  - And a non-member still receives reason `forbidden`

## Dependencies
- 0000004-persistence-export: the migration runner and `src/sync-server/migrations/`
- REQ-002 supplies the verified subject and email
- REQ-004 adds members and invites to these tables

## Input Validation

- [ ] Input source: the canvas id from the document name, and the `sub` and `email` token claims
- [ ] Allowed character pattern: the canvas id keeps the pattern `[a-z0-9-]`. SQL takes every value as a parameter.
- [ ] maximum length: canvas id 64 characters, subject 255 characters, email 254 characters
- [ ] Failure behaviour: refuse the connection with reason `forbidden`. Log `storage-error` for a failed query and refuse the connection.
- [ ] Logging policy: the log shows the canvas id and the subject. It never shows an email address.

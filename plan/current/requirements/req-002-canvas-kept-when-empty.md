---
title: "Requirement: REQ-002 - Canvas kept when empty"
summary: "The server stores a canvas when the last client leaves, and the next client loads it."
status: "active"
version: "0.4.0"
---
# Requirement: REQ-002 - Canvas kept when empty

**Feature:** 0000004-persistence-export
**Source:** US-002
**Priority:** must-have

## User Story

As a facilitator, I return to a canvas after every collaborator has left, so that the map waits for the next session.

## Functional Requirements
- The sync-server component stores a canvas when its last client disconnects. Hocuspocus unloads the document at that moment.
- A client that connects later loads the stored state from PostgreSQL and sees every sticky.
- Each canvas keeps its own row. The stickies of one canvas never appear in another canvas.
- An integration test covers both cases against a real PostgreSQL database.

## Acceptance Criteria
- [ ] AC-1: A new client sees every sticky after the last client leaves
  - Given a canvas with three stickies and one connected client
  - When the client disconnects and a new client connects to the same canvas
  - Then the new client sees all three stickies with their text and positions
- [ ] AC-2: Two canvases stay isolated
  - Given the canvases `alpha` and `beta`, each with its own stickies
  - When a client leaves each canvas and a new client opens each one
  - Then `alpha` shows only its own stickies and `beta` shows only its own

## Dependencies
- REQ-001: the storage extension and the `canvas_documents` table
- PostgreSQL 16 in the integration test

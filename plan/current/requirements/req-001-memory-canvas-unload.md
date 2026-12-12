---
title: "Requirement: REQ-001 - Memory canvas unload"
summary: "In memory mode, a canvas keeps its content after it unloads, until a restart."
status: "active"
version: "0.18.16"
---
# Requirement: REQ-001 - Memory canvas unload

**Feature:** 0000087-memory-canvas-unload
**Source:** US-001
**Priority:** must-have

## User Story

As a developer on a memory-mode server, I find a canvas as I left it after its last client leaves.

## Functional Requirements
- Component: sync-server (ADR-0103).
- Without `databaseUrl`, a memory document store gives Hocuspocus the load and store hooks.
- The store logs `canvas-loaded` and `canvas-stored` as the PostgreSQL store does.

## Acceptance Criteria
- [ ] AC-1: Canvas survives unload
  - Given a memory-mode server and a canvas with a sticky and the phase `software-design`
  - When the last client leaves and the server stores and unloads the canvas
  - Then the next load gives the same sticky and phase
- [ ] AC-2: New canvas
  - Given a memory-mode server
  - When a client opens a canvas that no store holds
  - Then the canvas loads empty, with a `canvas-loaded` log of 0 bytes

## Dependencies
- None

## Input Validation

- [ ] Input source: the Hocuspocus store hook
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged
- [ ] Logging policy: canvas id and byte count only

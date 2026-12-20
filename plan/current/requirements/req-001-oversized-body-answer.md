---
title: "Requirement: REQ-001 - Answer to an oversized upload"
summary: "A client that uploads too much always reads the 400 answer."
status: "active"
version: "0.24.94"
---
# Requirement: REQ-001 - Answer to an oversized upload

**Feature:** 0000142-oversized-body-answer
**Source:** US-001
**Priority:** must-have

## User Story

As an agent author, I want a clear answer to an oversized upload, so that I can fix my request.

## Functional Requirements
- The server sends the whole 400 answer before it drains.
- It drops at most 32 MiB for at most 5 s.
- A chunked body gets the same answer as a declared one.

## Acceptance Criteria
- [ ] AC-1: an oversized body gets a readable 400
  - Given a client that writes its whole body before it reads
  - When it sends a body over the cap, declared or chunked
  - Then it reads 400 `body-too-large` and `Connection: close`
- [ ] AC-2: the drain has limits
  - Given a refused upload
  - When it passes the byte limit or the time limit, or the client leaves
  - Then the server stops reading and closes

## Dependencies
- ADR-0021

## Input Validation

- [ ] Input source: request body
- [ ] Allowed character pattern: any bytes
- [ ] maximum length: the cap of the route, then 32 MiB dropped
- [ ] Failure behaviour: 400 body-too-large
- [ ] Logging policy: the route and the code only

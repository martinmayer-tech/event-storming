---
title: "Requirement: REQ-001 - Sticky length unit"
summary: "The MCP sticky tools count text and notes in UTF-16 code units, as the server does."
status: "active"
version: "0.16.8"
---
# Requirement: REQ-001 - Sticky length unit

**Feature:** 0000081-sticky-text-length-unit
**Source:** US-001
**Priority:** must-have

## User Story

As an MCP agent, I get an input error with no request for sticky text or a note the server would refuse.

## Functional Requirements
- Component: agent-mcp (ADR-0097).
- `add_sticky` and `update_sticky` refuse text or a note over 500 UTF-16 code units.
- The schema descriptions and the OpenAPI text name the unit.

## Acceptance Criteria
- [ ] AC-1: Over the limit
  - Given a linked MCP client
  - When it calls `add_sticky` with 251 emoji, or `update_sticky` with a note of 251 emoji
  - Then the tool returns an input validation error and sends no request
- [ ] AC-2: At the limit
  - Given a linked MCP client
  - When it calls `add_sticky` with 250 emoji and a note of 500 letters
  - Then the server stores the sticky

## Dependencies
- None

## Input Validation

- [ ] Input source: the MCP tool call
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 500 UTF-16 code units for text and for a note
- [ ] Failure behaviour: input validation error, no request
- [ ] Logging policy: unchanged

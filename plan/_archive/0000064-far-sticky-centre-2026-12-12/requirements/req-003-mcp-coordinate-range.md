---
title: "Requirement: REQ-003 - MCP coordinate range"
summary: "The MCP sticky tools state the coordinate range in their schema and refuse past it."
status: "active"
version: "0.16.5"
---
# Requirement: REQ-003 - MCP coordinate range

**Feature:** 0000064-far-sticky-centre
**Source:** US-002
**Priority:** must-have

## User Story

As an agent, I learn the coordinate range from the tool schema and get a clear refusal past it.

## Functional Requirements
- Component: agent-mcp (ADR-0080).
- `coordinateSchema` bounds x and y to `MAX_COORDINATE` either way.
- The tool list shows `minimum` and `maximum` on each sticky coordinate.

## Acceptance Criteria
- [ ] AC-1: The tool refuses a far coordinate
  - Given an agent with an editor token
  - When it calls `add_sticky` with x 1e9
  - Then the tool answers an input error and sends no request
  - And the `add_sticky` schema shows `maximum` 100000000 on x

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the MCP tool arguments `x` and `y`
- [ ] Allowed character pattern: a finite number from -1e8 to 1e8
- [ ] maximum length: not applicable
- [ ] Failure behaviour: an MCP input error
- [ ] Logging policy: unchanged

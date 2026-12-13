---
title: "Requirement: REQ-001 - MCP doc tool count"
summary: "Every stated MCP tool count matches the tools the server lists."
status: "active"
version: "0.16.10"
---
# Requirement: REQ-001 - MCP doc tool count

**Feature:** 0000095-mcp-doc-tool-count
**Source:** US-001
**Priority:** must-have

## User Story

As a person who sets up an agent, I read the true tool count and every tool group.

## Functional Requirements
- Component: agent-mcp (ADR-0111).
- The README, the setup page, and the agent-mcp docs state 14 tools.
- The README and the scope name the chat tools.
- A docs test checks each "N tools" claim against the tool list.

## Acceptance Criteria
- [ ] AC-1: Stated counts
  - Given the README, `docs/agent-mcp.md`, and the agent-mcp docs
  - When the docs test reads each "N tools" claim
  - Then each N equals the 14 tools that the server lists
  - And the README names `send_chat` and `read_chat`

## Dependencies
- None

## Input Validation

- [ ] Input source: none, docs only
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the docs test fails
- [ ] Logging policy: unchanged

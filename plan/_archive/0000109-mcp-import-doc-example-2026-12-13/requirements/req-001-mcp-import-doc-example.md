---
title: "Requirement: REQ-001 - MCP import doc example"
summary: "The MCP guide import example passes the canvas file parser."
status: "active"
version: "0.16.12"
---
# Requirement: REQ-001 - MCP import doc example

**Feature:** 0000109-mcp-import-doc-example
**Source:** US-001
**Priority:** must-have

## User Story

As an agent operator, I copy the MCP guide import example and it imports.

## Functional Requirements
- Component: agent-mcp (ADR-0125).
- The `import_canvas` example in `docs/agent-mcp.md` holds a full canvas file.
- The MCP doc guard parses the example file with `parseCanvasJson` from board-model.

## Acceptance Criteria
- [ ] AC-1: Example imports
  - Given the `import_canvas` example in the MCP guide
  - When the guard parses its `file` with `parseCanvasJson`
  - Then the parser accepts it
  - And the guard fails if the guide holds no such example

## Dependencies
- None

## Input Validation

- [ ] Input source: repo files
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the guard fails and names the doc
- [ ] Logging policy: none

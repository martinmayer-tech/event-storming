---
title: "Requirement: REQ-001 - Config check first"
summary: "The MCP main module checks its config before it loads any server module."
status: "active"
version: "0.10.1"
---
# Requirement: REQ-001 - Config check first

**Feature:** 0000034-mcp-start-timing-flake
**Source:** US-001
**Priority:** must-have

## User Story

As an agent operator, I see a config error within 2 s, so that a bad setup fails fast.

## Functional Requirements
- Component: agent-mcp.
- `src/main.ts` imports only `./config` before `parseConfig` runs.
- After the check passes, `src/main.ts` loads the MCP SDK transport, the API client, the logger, the server, and the token source with dynamic imports.
- A config error still writes one line that names the variable, then exits with code 1.

## Acceptance Criteria
- [ ] AC-1: A config error loads no server module
  - Given a start with `EVENT_STORMING_TOKEN` missing
  - When the process exits
  - Then it has loaded no module from `@modelcontextprotocol/sdk` and no `src/server.ts`
- [ ] AC-2: A valid config still starts the server
  - Given a start with a valid canvas and token
  - When an MCP client connects and calls a tool
  - Then the call succeeds, as the existing start tests show

## Dependencies
- None

## Input Validation

- [ ] Input source: process environment
- [ ] Allowed character pattern: as `parseConfig` checks today
- [ ] maximum length: as `parseConfig` checks today
- [ ] Failure behaviour: one stderr line naming the variable, exit code 1
- [ ] Logging policy: raw value not logged

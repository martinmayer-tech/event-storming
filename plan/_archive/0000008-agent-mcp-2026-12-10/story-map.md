---
title: "Story Map - 0000008-agent-mcp"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000008-agent-mcp

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Start the server | Add `event-storming-mcp` to an MCP host config with the three env vars | US-004 | REQ-004 |
| Start the server | Stop at start with exit code 1 when an env var is missing or bad | US-001 | REQ-001 |
| Start the server | List the 8 tools and their input schemas from the MCP host | US-004 | REQ-004 |
| Start the server | Start an MCP transport over HTTP | none | gap: out of scope |
| Act on stickies | List the stickies of the canvas | US-001 | REQ-001 |
| Act on stickies | Read one sticky by id | US-001 | REQ-001 |
| Act on stickies | Add a sticky with text, kind, and position | US-001 | REQ-001 |
| Act on stickies | Edit, move, and re-kind a sticky | US-001 | REQ-001 |
| Act on stickies | Delete a sticky | US-001 | REQ-001 |
| Act on stickies | Get the API error code as a tool error | US-001 | REQ-001 |
| Act on stickies | Work on a second canvas from the same process | none | gap: out of scope |
| Move canvas files | Export the canvas file | US-002 | REQ-002 |
| Move canvas files | Import a canvas file and read the imported and skipped counts | US-002 | REQ-002 |
| Follow changes | Read the changes since a cursor | US-003 | REQ-003 |
| Follow changes | Wait for the next change with `waitMs` | US-003 | REQ-003 |
| Follow changes | Learn of a gap after a buffer overflow or a reconnect | US-003 | REQ-003 |
| Follow changes | Learn that the token lost access | US-003 | REQ-003 |
| Follow changes | Subscribe to an MCP resource for canvas changes | none | gap: out of scope |
| Follow changes | See agent marks in the presence list and history | none | gap: out of scope |
| Manage access | Issue or revoke an agent token through MCP | none | gap: out of scope |
| Learn the server | Read the setup page and the README section | US-004 | REQ-004 |
| Learn the server | Watch an MCP agent and a person edit one canvas in a browser test | US-004 | REQ-004 |

## Gaps

- An MCP transport over HTTP: the design puts it out of scope. It would need its own authentication path.
- A second canvas per process: one token binds one canvas (ADR-0019). A later row may add a canvas argument per tool.
- MCP resource subscriptions: the design defers them. The `get_changes` tool covers the need.
- Agent marks in presence and history: row 0000009 adds them.
- Token issue and revocation through MCP: only a signed-in owner manages tokens, in the **Share** panel.

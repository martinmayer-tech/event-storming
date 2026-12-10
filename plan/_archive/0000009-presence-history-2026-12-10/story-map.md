---
title: "Story Map - 0000009-presence-history"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000009-presence-history

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| See who is here | Open a canvas and see my own name in the presence list | US-001 | REQ-001 |
| See who is here | See another person join and leave within 500 ms | US-001 | REQ-001 |
| See who is here | Tell an agent from a person by a text "Agent" badge | US-001 | REQ-001 |
| See who is here | See an agent that only calls REST stay listed for 60 s after its last call | US-001 | REQ-001 |
| See who is here | Set my own display name in the browser | none | gap: out of scope |
| See who is here | See the live cursors of other people | none | gap: out of scope |
| Trace a change | Open the history panel from the "History" button | US-002 | REQ-002 |
| Trace a change | Read "No changes yet" on a new canvas | US-002 | REQ-002 |
| Trace a change | Read each entry with actor, badge, action, excerpt, and time | US-002 | REQ-002 |
| Trace a change | See a new entry arrive without a reload | US-002 | REQ-002 |
| Trace a change | Load older entries, 50 at a time | US-002 | REQ-002 |
| Trace a change | Search or filter the history | none | gap: out of scope |
| Trace a change | Undo or restore a change from the history | none | gap: out of scope |
| Keep the record | Record each sticky add, edit, move, and delete with its actor | US-003 | REQ-003 |
| Keep the record | Merge a drag into one entry within the 5 s merge window | US-003 | REQ-003 |
| Keep the record | Keep the newest 10,000 entries per canvas | US-003 | REQ-003 |
| Keep the record | Read the history after a server restart | US-003 | REQ-003 |
| Keep the record | Keep edits flowing when a history write fails | US-003 | REQ-003 |
| Keep the record | Record access changes and token changes | none | gap: out of scope |
| Read as an agent over REST | Read the presence list of the canvas | US-004 | REQ-004 |
| Read as an agent over REST | Read a page of history and the cursor for the older page | US-004 | REQ-004 |
| Read as an agent over REST | Get `400 invalid-query` for a bad cursor or limit | US-004 | REQ-004 |
| Read as an agent over MCP | Call `list_presence` | US-005 | REQ-005 |
| Read as an agent over MCP | Call `get_history` with an optional cursor and limit | US-005 | REQ-005 |
| Read as an agent over MCP | Read the tool docs in `docs/agent-mcp.md` | US-005 | REQ-005 |
| Read as an agent over MCP | Subscribe to presence or history as an MCP resource | none | gap: out of scope |
| Check the whole path | Watch a person see an agent in presence and history in a browser test | US-002 | REQ-002 |

## Gaps

- A display name set in the browser: names come from verified tokens only (design security layer). A client-set name could fake an actor.
- Live cursors: the brief puts pointer positions out of scope. Presence lists actors only.
- History search and filters: the design defers them. Paging by time meets the north star.
- Undo or restore from history: the north star does not ask for it.
- Access and token change history: the brief puts it out of scope. The audit of access belongs to a later row.
- MCP resource subscriptions for presence and history: ADR-0022 defers MCP resources. The two read tools cover the need.

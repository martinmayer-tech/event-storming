---
title: "Story Map - 0000024-proximity-text-chat"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000024-proximity-text-chat

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Talk to people nearby | Send a short message from my view centre | US-001 | REQ-001 |
| Talk to people nearby | Get a clear refusal for an empty, long, or flooded message | US-001 | REQ-001 |
| Talk to people nearby | See my message reach near browsers without a reload | US-001 | REQ-001 |
| Talk to people nearby | Send a direct message to one person | none | gap: out of scope |
| Use the chat panel | Open the panel from the **Chat** button | US-002 | REQ-002 |
| Use the chat panel | Read "No messages nearby" on a new canvas | US-002 | REQ-002 |
| Use the chat panel | Read near messages with sender, Agent label, and time | US-002 | REQ-002 |
| Use the chat panel | Send by keyboard with Enter | US-002 | REQ-002 |
| Use the chat panel | Read that every member can read chat | US-002 | REQ-002 |
| Use the chat panel | Edit or delete a sent message | none | gap: out of scope |
| Chat as an agent over REST | Post a message at a chosen point | US-003 | REQ-003 |
| Chat as an agent over REST | Read messages after a cursor, near a point | US-003 | REQ-003 |
| Chat as an agent over REST | Get `429 rate-limited` for a flood | US-003 | REQ-003 |
| Chat as an agent over REST | Receive chat on the event stream | none | gap: out of scope |
| Chat as an agent over MCP | Call `send_chat` | US-004 | REQ-004 |
| Chat as an agent over MCP | Call `read_chat` with an optional cursor and point | US-004 | REQ-004 |
| Check the whole path | Watch two near browsers and an agent chat while a far browser sees nothing | US-002 | REQ-002 |
| Keep chat | Read chat after a server restart | none | gap: out of scope |

## Gaps

- Direct messages: the brief puts them out of scope. Proximity chat speaks to everyone near.
- Message edits and deletes: the brief puts them out of scope.
- Chat on the event stream: the brief puts it out of scope. `read_chat` and `GET /chat` cover agents.
- Chat after a restart: ADR-0035 keeps chat in memory by design.

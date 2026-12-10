---
title: "Domain Glossary - Presence and history"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.9.0"
---
# Domain Glossary - Presence and history

**Feature:** 0000009-presence-history
**Version:** 0.9.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Agent | A program that acts on a canvas with an agent token rather than a human sign-in | digital collaborator, bot | sync-server, canvas-web, agent-mcp, e2e |
| Agent token | A credential bound to one canvas and one role, `editor` or `viewer`, with an owner-set name of 1 to 64 characters. sync-server owns it. | API token | sync-server, canvas-web, agent-mcp |
| Actor | The writer of a change or a present party: kind `human` with an OIDC subject as `id`, or kind `agent` with a token id as `id`. This row adds a display `name`. | author | sync-server, canvas-web, agent-mcp |
| Display name | The name a person or agent shows in presence and history. A person gets `preferred_username`, or "Person " plus the first 8 characters of the subject. An agent gets its token name. Never an email. | name, actor name | sync-server, canvas-web, agent-mcp |
| Presence | The state of an actor that holds a Yjs connection or an open event stream on a canvas, or made a REST call there in the last 60 s | online, here | sync-server, canvas-web, agent-mcp |
| Presence registry | The in-memory map per canvas in sync-server that holds one entry per present actor: `{ kind, id, name, lastSeenAt }`. Nothing stores it. | registry | sync-server |
| History entry | One stored record of a sticky change: `{ id, at, actor, action, stickyId, stickyKind, excerpt }`, with action `add`, `update`, or `delete` | entry, history row | sync-server, canvas-web, agent-mcp |
| History recorder | The sync-server observer of the sticky map of every loaded document. It writes one history entry per sticky per transaction. | recorder | sync-server |
| Excerpt | The first 80 characters of a sticky's text after the change. On delete it holds the text before the change. | snippet | sync-server, canvas-web, agent-mcp |
| Merge window | The 5 s span in which an update merges into the same actor's latest entry for the same sticky. The merged entry keeps its action and takes the new time and excerpt. | merge | sync-server |
| History cap | The limit of 10,000 history entries per canvas. Each insert deletes the canvas's entries older than the newest 10,000. | retention cap | sync-server |
| History cursor | The entry id, a decimal string, that a client passes as `before` to read the next older page. The route returns it as `next`. | `before`, `next` | sync-server, canvas-web, agent-mcp |
| Agent badge | The text label "Agent" beside an agent's name in the presence list and the history panel, so colour is not the only cue | badge | canvas-web, e2e |
| Stateless push | A server-authored Hocuspocus stateless message to every browser of a canvas. This row sends `presence` and `history` pushes. It never changes the Yjs document. | stateless message | sync-server, canvas-web |
| Event stream | The JSON WebSocket at `/api/v1/canvases/{id}/events` that sends a snapshot and then each sticky change. An open stream makes its actor present. | stream | sync-server, agent-mcp |
| Awareness state | The client-set Yjs state that each browser sends as a heartbeat. It never sets a display name or presence. | awareness | canvas-web, sync-server |
| Tool error | A tool result with `isError: true` and the text `{status} {error code}`, such as `400 invalid-query` | error result | agent-mcp, docs |

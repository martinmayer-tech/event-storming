---
title: "ADR 0023: Presence and history"
summary: "The sync server keeps a presence registry in memory and records each sticky change in a new canvas_history table. Names come from verified tokens only. Browsers get stateless pushes, and agents read two new REST routes and two MCP tools."
status: "accepted"
component: "sync-server"
version: "0.9.0"
---
# ADR-0023 - Presence and history

**Feature:** 0000009-presence-history
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-10T05:29:24Z

## Context

The north star asks that agent actions show as agent-authored in the presence list and in the history. Release 0.8.0 has neither.

Release 0.7.0 names the writer of each change on the event stream as `{ kind, id }` (ADR-0021). `actorOf` reads it from the Hocuspocus transaction origin. An agent token carries a name that its owner chose (ADR-0019). A verified OIDC token carries `preferred_username`.

Browsers already hold a Hocuspocus connection per canvas. Hocuspocus 4.10 sends stateless messages over that connection.

## Decision

### Display names

This section serves REQ-001 and REQ-003.

- A person's name is the verified `preferred_username`. The server cuts a name over 64 characters to 64, to fit the column check. With no such claim, or a claim that holds `@`, the name reads "Person " plus the first 8 characters of the subject.
- An agent's name is its token name.
- The server never shows an email address. Client awareness state never sets a name.
- `ConnectionContext` and `RestContext` gain a `name` field. The event stream actor keeps its 0.7.0 shape `{ kind, id }`, so the stream contract stays unchanged.

### Presence registry

This section serves REQ-001.

- The registry lives in sync-server memory, one map per canvas.
- An actor counts as present while it holds a Yjs connection or an open event stream. A REST call keeps it present for 60 s.
- An entry reads `{ kind, id, name, lastSeenAt }`. `id` is the subject for a person and the token id for an agent.
- The list holds one entry per actor, agents last, then sorted by name.
- On each change the server pushes `{ "type": "presence", "actors": [...] }` to every browser of the canvas. A new connection gets the list at once.

### History recorder

This section serves REQ-003.

- The recorder observes the sticky map of every loaded document, not only while an event stream is open.
- It names the actor through the transaction origin, as `actorOf` does, and adds the name from the context.
- It skips a transaction with no actor, such as a load or a migration.
- It writes one entry per sticky per transaction, with the action `add`, `update`, or `delete`.
- An update merges into the same actor's latest entry for that sticky when that entry is under 5 s old. The merged entry keeps its action and takes the new time and excerpt.
- The excerpt holds the first 80 characters of the sticky text after the change. A delete keeps the text before it.
- A failed write logs the canvas id and error code. It never blocks the edit.
- The server pushes `{ "type": "history", "entry": {...} }` for each new or merged entry.

### Storage

This section serves REQ-003.

- Migration 004 adds the table `canvas_history`, owned by sync-server. The change is additive.
- The columns follow `src/sync-server/docs/migrations/proposed-canvas-history.md`. A row cascades away with its canvas.
- An index on `(canvas_id, entry_id desc)` serves the newest-first read.
- Each insert deletes the canvas's rows older than the newest 10,000.
- A memory store with the same interface serves tests.

### Read paths

This section serves REQ-002, REQ-004, and REQ-005.

- `GET /api/v1/canvases/{canvasId}/presence` returns `{ actors }`.
- `GET /api/v1/canvases/{canvasId}/history?before&limit` returns `{ entries, next }`, newest first. `limit` runs from 1 to 100, with 50 as the default.
- `before` must match `^[0-9]{1,19}$`. A bad `before` or `limit` returns 400 `invalid-query`.
- Both routes need read access, as `GET /stickies` does. Each read checks current access.
- agent-mcp adds the tools `list_presence` and `get_history`. Both carry `readOnlyHint` true. `get_history` marks excerpts as untrusted data.
- canvas-web shows a presence list in the toolbar and a history panel. An "Agent" text badge marks agents, so colour is not the only cue (REQ-001, REQ-002).
- A failed history read makes the browser panel show "History is unavailable".

## Alternatives Considered

Presence source:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Server registry (chosen) | Covers Yjs, event stream, and REST actors. Names come from verified tokens. | The server holds one more map per canvas | Meets REQ-001 and REQ-004 for every actor kind |
| Client awareness state | Built into Yjs. No server code. | A REST or stream agent has no awareness state. A client can set any name. | Misses REST agents and lets a client fake a name |

History store:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| PostgreSQL table (chosen) | Survives a restart. Pages by index. The cap runs in SQL. | One migration and one more write per change | Meets REQ-003 with bounded growth |
| History inside the Yjs document | No new table. Syncs to every client. | Every client downloads the whole history. A client can rewrite it. | Bloats the document and trusts the client |
| Memory only | No storage cost | A restart loses it | Fails REQ-003 |

Merge window:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| No merge | Every change keeps its own row | A drag writes one row per frame | Floods the table and the panel |
| 5 s (chosen) | A drag or a typing burst makes one row | Two quick edits by one actor read as one | Keeps the history readable |
| 30 s | Fewer rows | Hides separate edits within half a minute | Loses too much detail |

Name source:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Verified tokens (chosen) | A client cannot fake a name. No email leaks. | A person without `preferred_username` reads as a short subject | Meets the security goal of the design |
| Client-set names | A person picks any label | Any client can pose as another actor | Breaks trust in agent marks |

Delivery to browsers:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Stateless push (chosen) | Uses the open Hocuspocus link. Meets the 500 ms and 2 s targets. | The browser needs a message handler | Fastest path with no new socket |
| Browser polling | Reuses the REST routes | Adds load and lag. Needs a REST token in the browser loop. | Misses the latency targets at a sane poll rate |

## Build notes

- An agent with no token name shows as "Agent " plus the first 8 characters of its token id. The person rule sets the pattern.
- If the history push to browsers throws, the recorder logs `history-push-failed` with the canvas id. The edit and the stored entry stand.
- If a merge finds that its entry no longer exists, the recorder appends a new entry.

## Affected Components

| Component | Impact |
|-----------|--------|
| sync-server | Owns `canvas_history`, the registry, the recorder, the pushes, and the two routes |
| canvas-web | Shows the presence list and the history panel |
| agent-mcp | Adds `list_presence` and `get_history` |
| e2e | Tests that a person sees an agent in presence and history |

## Consequences

**Positive:**
- A person sees which actors are agents, both live and after the fact.
- History survives a restart and stays bounded at 10,000 entries per canvas.
- Agents read presence and history through REST or MCP with no new auth model.

**Negative:**
- Each sticky change costs one more database write, and each merge one update.
- Presence resets when the server restarts. Each client reappears on reconnect.
- A quick second edit by one actor within 5 s hides inside the first entry.

**Risks:**
- A failed history write drops the entry. The server logs the canvas id and error code.
- Excerpts carry sticky text that may steer an agent. The MCP tool marks it as untrusted.
- A person who lost access could see old text through history. Each read checks current access.

## Related ADRs

- ADR-0019 - depends-on
- ADR-0020 - related-to
- ADR-0021 - extends
- ADR-0022 - extends

## Revision

- 2026-12-10, feature 0000018-bounded-history-writes: ADR-0028 amends the history recorder and the storage cap. Queued updates coalesce. Each canvas queue holds at most 1,000 writes. The Postgres store trims on the first insert per canvas, then every 100th insert. A canvas still holds at most 10,000 entries.

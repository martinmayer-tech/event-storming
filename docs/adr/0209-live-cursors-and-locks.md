---
title: "ADR 0209: Live cursors, edit outlines, and sticky locks"
summary: "Each page streams its cursor and the stickies it holds through Yjs awareness, at most 40 updates in 10 s. Others see an eased cursor and an outline, and the app and the REST API refuse changes to a held sticky."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0209 - Live cursors, edit outlines, and sticky locks

**Decided by:** agent, within limits the human set. The human asked for live cursors, outlines of stickies that others add or edit, and locks on those stickies. They set a cap of 40 awareness updates in 10 s and asked each page to ease a remote cursor between points. The agent chose the rest of the design.
**Date:** 2026-12-30

## Context

People on one board could not see where the others worked. Two people could type on one sticky at once, and the later write replaced the earlier text without a word. Yjs awareness already carried one heartbeat number per connection. ADR-0150 capped it at 20 updates in 10 s and dropped every other field, so a page could not forge a name or a colour.

## Decision

### What a page sends

- A page sends two new awareness fields next to `heartbeat`.
  - `cursor` holds the pointer as `{x, y}` in whole board units, or null once the pointer leaves the board.
  - `editing` holds `{ids, mode}`: up to 100 sticky ids and one of `add`, `edit`, or `drag`. It holds null when the page holds nothing.
- One pacer in the page sends every field. It merges pending fields into one update. It sends at most one update per 300 ms, and at most 36 in 10 s.
- The heartbeat goes out only after 4 s with no other update. A moving pointer keeps the link alive by itself.
- A pointer over a panel, the rail, or a bar counts as off the board.

### What the server keeps

- The ADR-0150 hook still re-encodes each update and drops every unknown field. It now keeps a checked `cursor` and a checked `editing`, and drops a field of the wrong shape or size.
- The hook stamps each state with `user: {id, name}` from the verified token. It never reads a name from the page.
- The hook stamps `editing.since` with the server clock when a page starts to hold a set of ids. It keeps that stamp while the set stays the same. The page learns its own stamp from a stateless `edit-start` message, since Yjs does not apply an echo of its own state.
- The cap rises from 20 to 40 updates in 10 s per connection. The forged-id check stays.

### Cursors

- Each page draws the others' cursors in a DOM layer over the board, with the person's name in a label. The colour comes from their user id, so it stays the same on every page.
- A page eases each remote cursor in a straight line over 300 ms, one send interval. A curved ease would pulse at each update. With reduced motion on, the page places the cursor at once.
- A cursor hides after 5 s with no move, and at once when the pointer leaves the board.

### Outlines and locks

- A sticky that someone adds, edits, or drags gets an outline in their colour, with a lock mark and their name. The outline lives in the app only, never in board images.
- A lock keeps everyone else off a held sticky. Another tab of the same person stays free, as with their own REST calls.
  - The board refuses to open its text, drag it, or delete it.
  - Its edit menu shows "Locked: Ana is editing this sticky" and offers only **Duplicate**.
  - Its row in the **Stickies** panel shows the same words, and its Move, Edit, and Delete buttons point to them.
- When two people start on one sticky at once, the earlier `since` wins and the lower client id breaks a tie. The other page closes its text and says who started first.
- A lock ends when the edit ends, when the person leaves, or when the link drops. If a page sends nothing for 12 s, the lock ends too.

### Server enforcement

- The REST API refuses `PATCH` and `DELETE` on a held sticky with 423 `{"error":"sticky-locked","heldBy":"Ana"}`. A call with the holder's own sign-in passes. MCP turns this into a refusal that quotes the name and says to wait.
- The server does not refuse a live Yjs update on a held sticky. The sync protocol has no per-update refusal. ADR-0150 closes the link with `invalid-update`, which stops the page until a reload. A short lock race would cost a person their link.
- The trade-off is plain. A modified page, or an agent that writes through Yjs, can still change a held sticky. Locks guard against accidents between pages that follow the rules. They are not a security control, and access rules still decide who may write.

### Limits

- Tidy up, the shifts that make room for a pivotal event, an import, a batch, and undo still move or change a held sticky. They act on many stickies at once, and a refusal halfway would leave the board in a muddle.
- The walkthrough and rephrase toggles hide while someone holds a sticky, since the locked menu offers only **Duplicate**.

### Accessibility

- A lock never relies on colour alone. The outline carries a lock mark and a name, and the menu and the list carry the words.
- When a person focuses or selects a held sticky, a live region says "Locked: Ana is editing this sticky." A refused change says the same.
- Screen readers skip the cursor layer, since the list and the menu already say who holds what.

## Alternatives

| Option | Why not |
|--------|---------|
| Refuse live Yjs updates on a held sticky | A refusal closes the link, and a race of a few milliseconds would cost a person their link |
| Store locks in the Yjs document | Locks would outlive a page that closed without cleaning up, and every lock would land in history |
| Send each pointer move | A fast pointer sends hundreds of updates a second and passes any fair cap |
| A curved ease between points | Each update starts a new curve, so the cursor speeds up and slows down at each point |
| Lock by the first write | Two people could both type for seconds before either write landed |

## Consequences

- People see who works where and cannot overwrite each other's text by accident.
- Awareness traffic rises to at most 40 updates in 10 s per connection. Each update stays small.
- A REST or MCP write can now fail with 423 for a few seconds. Agents must wait and try again.
- An old page that sends only the heartbeat still works. It shows no cursors and takes no locks.

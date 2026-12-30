---
title: "Backlog Entry: 0000206 - Live cursors, edit outlines, and sticky locks"
summary: "Show each contributor's cursor live, outline the stickies they are adding or editing, and lock those stickies so two people never change one at once."
status: "open"
priority: "high"
theme: "collaboration"
---
# Backlog Entry: 0000206 - Live cursors, edit outlines, and sticky locks

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-30

---

## Problem

People on one board can't see where the others are working. The presence list names who is online, but the canvas shows no cursor and no sign of who is editing what. Two people can edit or drag one sticky at the same time. Yjs merges the result, but the text or position one person sees can jump under them. The server relays only a heartbeat in awareness and drops every other field (ADR-0150). That ADR notes that a cursor feature must extend the hook.

## Suggested Action

- Stream each contributor's cursor in board coordinates through awareness. Draw it with their name and a stable colour. Throttle it to fit a cap of 40 awareness updates in 10 seconds for each connection (human, 2026-12-30). On the receiving side, ease each cursor from its last point to the next, so it tracks smoothly between updates. The heartbeat (every 4 seconds) and the editing changes share the cap. So a cursor sends at most about 3 updates a second, and the ease spans about one send interval. Hide it after a short idle time or when the pointer leaves the canvas.
- Outline a sticky in that person's colour while they add, edit, or drag it, with their name on the outline. Show the outline in the app only, not in board images.
- Lock a sticky while one person edits or drags it. Others see the outline and a lock mark, and can't edit, move, or delete it. The lock lasts only as long as the edit. It ends when the person stops editing, leaves, or loses the link. A short timeout ends it as a safety net.
- Decide in the ADR whether the sync server enforces locks on Yjs updates, or whether only the app respects them. When an agent writes to a held sticky through the REST API or MCP, give a clear refusal that names the holder, or wait.
- Extend the ADR-0150 hook to allow the cursor and the editing fields with checked shapes and sizes. Keep the forged-id check, and raise the rate cap from 20 to 40 updates in 10 seconds.
- Accessibility: never rely on colour alone. When a person focuses a held sticky, tell their screen reader who holds it. With reduced motion on, place each cursor at its new point without easing.
- Add unit tests for the awareness shapes and lock expiry, and sync-server tests for the hook. Add a two-browser Playwright test that shows a cursor, an outline, and a refused edit. Take screenshots with two people on one board.

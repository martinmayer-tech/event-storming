# Changelog (0000206-live-cursors-and-locks, 30 Dec 2026)

**Feature:** Live cursors, edit outlines, and sticky locks
**Version:** 0.55.0
**PR:** [#242](https://github.com/martinmayer-tech/event-storming/pull/242)

## What changed

- Each page streams its pointer in board units through Yjs awareness (ADR-0209). Others see the cursor with the person's name in a colour that stays the same for them.
- A receiving page eases each cursor in a straight line over 300 ms, one send interval. With reduced motion on, the cursor jumps.
- One pacer sends every awareness field, at most once per 300 ms and 36 times in 10 s. The heartbeat goes out only after 4 s of quiet.
- The server keeps a checked cursor and editing field, and stamps the verified name and the edit start. The cap rises from 20 to 40 updates in 10 s.
- A sticky that someone adds, edits, or drags gets an outline in their colour with a lock mark and their name. Others can't open, drag, move, or delete it, and the menu and the Stickies list say who holds it.
- `PATCH` and `DELETE` on a held sticky answer 423 `sticky-locked` with `heldBy`. MCP turns that into a tool error that quotes the name and says to wait.
- A lock ends with the edit, the link, or 12 s with no awareness update.

## Why

People on one board could not see where the others worked, and two people could overwrite each other's text without a word. The human asked for cursors, outlines, and locks, with a cap of 40 updates in 10 s and eased cursors.

## Deviations

- The server doesn't refuse live Yjs updates on a held sticky. A refusal closes the link, so locks bind the app and REST callers only.
- Tidy up, the pivotal-event shifts, import, batches, and undo still move held stickies.

## Validation results

- board-model passed 561, canvas-web 921, agent-mcp 317, and sync-server 609 with 115 PostgreSQL and Keycloak cases skipped locally.
- `live-cursors.spec.ts` passed 1 of 1 in local Chromium across two browser contexts.

## Skipped phases

None

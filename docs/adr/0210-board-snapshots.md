---
title: "ADR 0210: Board snapshots at points in time"
summary: "The sync server keeps up to 50 snapshots of the board document per canvas, saves one at each workshop step change, and serves them to people and agents for reading, export, and comparison."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0210 - Board snapshots at points in time

**Decided by:** agent. The human set the twentieth goal on 2026-12-30: clear the full backlog. The agent chose the design.
**Date:** 2026-12-30

## Context

A workshop changes the board at every step. Teams wanted to look back at the board as it stood at the end of chaotic exploration, or before the timeline moved. They also wanted to export that board and see what changed between two steps. The history panel lists single sticky edits, so it can't show a whole board at a moment. ADR-0203 and ADR-0208 already draw, print, and report a board from its document.

## Decision

### What a snapshot holds

- A snapshot holds the Yjs state of a copy of the board document. It keeps the stickies, lanes, frames, connectors, workshop roots, and people.
- It leaves out the ballots of a vote before its reveal, and the reactions while the facilitator hides them (ADR-0206). A snapshot never shows what the board hid when someone saved it.
- It never holds awareness state, so no cursor, outline, or lock of ADR-0209 goes in.
- `board-model` holds `snapshotState`, `loadSnapshot`, the names, `diffStickies`, and `compareSvg`, so the app and the server share one set of rules.

### Storage

- The sync server stores each snapshot as a row of the new `canvas_snapshots` table, with its name, step, format, saver, sticky count, and board hash. The memory mode keeps the same fields in memory.
- A canvas holds at most 50 snapshots of at most 8 MiB each. A save runs under a transaction advisory lock per canvas, so two saves never pass the cap together.
- A canvas delete takes its snapshots with it.

### Automatic snapshots

- When the facilitator moves the workshop to another step, the server saves an automatic snapshot. It takes the name of the step that ended, such as "End of Chaotic exploration".
- The server reads the board in the same turn as the step change, so later edits stay out of it.
- It skips a board that matches the newest snapshot, by a hash of its stickies, lanes, frames, and connectors.
- At the cap, an automatic save replaces the oldest automatic snapshot. A person's own save at the cap gets 409 `snapshot-limit`, so no named snapshot goes without a person's choice.

### Roles

- Any member or agent token lists, reads, compares, and draws snapshots.
- An owner, an editor, or an editor token saves one. A viewer gets 403 `read-only`.
- The owner deletes any snapshot. An editor or an editor token deletes only its own.
- Only a person reads the raw Yjs state. An agent reads the JSON board, the picture, the report, and the canvas file instead.

### Routes and tools

- `GET` and `POST /api/v1/canvases/{canvasId}/snapshots` list and save. `GET /snapshots/compare?from=&to=` compares two.
- `GET /snapshots/{id}` gives the board as JSON. `/image`, `/report`, and `/export` give the picture, the report, and the canvas file through the live routes' code. `/state` gives the Yjs state. `DELETE /snapshots/{id}` deletes one.
- A save, by a person or by a step change, sends a stateless `snapshot` push with the saver's kind and name.
- The MCP server adds `save_snapshot`, `list_snapshots`, `get_snapshot`, `compare_snapshots`, and `delete_snapshot`. `get_board_image` and `get_board_report` take a `snapshot_id`.

### The app

- The History panel holds a "Snapshots" section with a save form, the list, and a compare form.
- **Open** shows the snapshot read-only in a dialog. The dialog draws it with the shared renderer, offers a zoom, and opens the board's own image, PDF, and report dialogs on the snapshot. It also saves the canvas file, which a person can import into a new board.
- **Compare** draws the later board with a mark per change. Each mark has its own colour, dash pattern, and letter, so colour never carries the meaning alone. Lists under headings name each added, removed, moved, and changed sticky.

## Alternatives

- Snapshots in the browser's storage would need no table. Nobody else on the team would see them, and agents could not read them.
- A snapshot as a JSON canvas file would be easier to read in SQL. It would lose the workshop roots, and the renderer and report already read a Yjs document.
- A rebuild from the history table would need no new storage. History keeps only 10,000 entries and no lanes, frames, or connectors, so an old board could not come back whole.
- A compare against the live board would save a step. It would need a second picture path for a board that changes while a person reads it. A person can save a snapshot first and compare that.
- A restore button would put an old board back in place. It would overwrite everyone's later work, so the canvas file import into a new board stays the way back.

## Consequences

- A team sees the board at each step with no action, and names its own snapshots too.
- Each snapshot costs up to 8 MiB of storage. 50 per canvas caps a board at about 400 MiB in the worst case, and a typical board saves a few hundred KiB each.
- Sticky text and names in a snapshot stay untrusted data, as on the live board.
- A snapshot keeps a person's name after they leave the board. A canvas delete removes it.

---
title: "ADR 0202: Event links, a glossary row, free pivotal columns, and undoable agent moves"
summary: "A batch sticky keeps its link to its event, glossary stickies sit below the flow, a new pivotal event takes a free column across lanes, and an agent's tidy lands as one batch that a person undoes from the History panel."
status: "partly superseded"
component: "board-model"
version: "0.1.0"
---
# ADR-0202 - Event links, a glossary row, free pivotal columns, and undoable agent moves

**Decided by:** agent. The human set the twentieth goal on 2026-12-30: clear the full backlog. The agent chose the design.
**Date:** 2026-12-30

**Status note:** ADR-0204 supersedes the reach of a pivotal event's link into its clear column. A pivotal event's column is now its own drawn width, as any event's is. The rest of this decision stands.

## Context

A live MCP test on 2026-12-28 found four gaps in the board-building tools. ADR-0199 and ADR-0200 then rewrote the batch layout and Tidy up. So the agent checked each gap again on the current code first. All four still reproduced:

1. A batch sticky with an `event` index stored no link. The summary found a hotspot's event by x, and it named no event for an opportunity.
2. A glossary sticky with no lane landed in the main loose row, above the first lane. A batch with two lanes put it at y 425, over a lane at 560.
3. `add_pivotal_event` stepped from the `after` event and looked at no other lane. Each pivotal event now draws a dashed line across the whole board (ADR-0199), so that line could cut through another lane's event.
4. `arrange_board` wrote one transaction, but no batch. The History panel offered no undo for an agent's tidy.

The MCP tool descriptions no longer named the removed Pivotal events lane. The MCP page still said the lane shows each event's text, and the API page still named a dotted line.

## Decision

### Event links

- A batch sticky with an `event` index stores that event's id in a new optional `event` field. The schema check allows only a sticky UUID there.
- Every route that reads a sticky returns the field. Export and import keep it, since an import keeps sticky ids.
- Readers trust the link only while the sticky stays in its event's column. Its left edge lies from 24 pixels before the event to the event's right edge. A pivotal event's column also holds the start of its clear column. A sticky that a person drags to another column reads as unlinked, so nobody has to clear the field.
- The summary names an event for each hotspot and opportunity. It tries a connector, then the link, then the nearest event by x in its lane. It marks a link as `(linked)`. Other linked kinds group under their event.
- Tidy up joins a sticky to its connector partner first, then to its linked event, then to the nearest event of its band.
- Only a batch sets the link. `POST /stickies` and `PATCH` don't take it, so no new field reaches the single-sticky tools.

### Glossary row

- A batch glossary sticky with no lane and no event runs in a row below every lane and sticky of the board and the batch. The row keeps 18 pixels below the lowest of them, so the largest seeded offset never lifts a term into a lane. It also sits at least 432 pixels below the event row, past the reach of Tidy up.
- Tidy up joins a term to an event only by a connector or a link. With lanes, a loose term of the main row goes in a row 16 pixels below the lowest lane. With no lanes, it stays in the main loose row. A second tidy writes nothing.
- Labels keep the reach of ADR-0200.

### Free pivotal columns

- A new route, `POST /api/v1/canvases/{canvasId}/pivotal-events`, adds a pivotal event in one write. `add_pivotal_event` calls it, and keeps its input and its deprecated `label`.
- With `after`, the new event goes past that event's column, its stacks, and any clear column, plus 8 pixels. A sticky of another lane that reaches into the column pushes it past that sticky.
- Stickies that start at or past that point, less two offsets of 12, count as later in time. When they block the column, they all move right by the same step, the least that frees a pivotal event's 208 pixels plus 8. Frames past the point move too, and a frame across the column grows. Lanes span the board and stay.
- With `x`, the event goes there, as before. With neither, it goes after the right edge of every event, not only the rightmost one.
- The new event carries the batch marks, and the moves join the same batch.

### Undoable agent moves

- A new `moves` root keeps one record for each batch that moved objects. Each record holds the author, the time, and the old and new place of each sticky, lane, and frame it moved.
- `POST /arrange` records its moves under a new batch id and returns the id as `batch`. A tidy that moves nothing records nothing and returns no `batch`. The app's own **Tidy up** button keeps its page undo and records nothing.
- The History panel lists a batch with moves, as in "Planner moved 21 stickies and 2 lanes". **Show** frames the moved stickies.
- **Undo** puts back each object that still sits where the batch put it, then deletes the record. An object that a person moved since keeps its place. For a pivotal event, the same step deletes the event. Ctrl+Z then reapplies the batch, with the step name of a tidy.
- Only the server's REST writes add or change a record. A live connection may only delete one, so a client can't forge moves. The board keeps the newest 20 records, and one record holds at most 20,550 places.
- The history store keeps one entry per changed sticky, as it does for `add_stickies`. The batch row in the History panel is the one undo step.
- The MCP summary still lists only what each batch added. No route returns move records, and agents don't need them.

### Stale text

- The MCP page now says each pivotal event draws a dashed line across the board, and the panel lists them. The API page names the dashed dark grey line.
- A test checks the tool descriptions, the input schemas, and the MCP and API pages. None may name the lane, the strip, a dotted line, or a phase name. It also checks that the deprecated `pivotalLabel` and `label` fields stay.

### Backlog

- The feature deletes its backlog entry and regenerates the backlog index, as ADR-0201 says.

### What this supersedes

- From ADR-0200, the rule that a term joins an event within 352 pixels in Tidy up. Labels keep it. The rest of ADR-0200 stands.

## Alternatives

- A connector for each link would need no new field. Arrows are rare on a freeform board (ADR-0199), so links would clutter it.
- Clearing the link on every move would keep the field exact. A group move or a frame move would then drop links that still hold, so the column rule wins.
- Moving later stickies with many `PATCH` calls from the MCP server would need no route. It would land in many updates, and a failure part way would leave a half-moved board.
- Placing the pivotal event in the next free column further right would move nothing. It would break the time order of the timeline.
- Undo through the page's own Y.UndoManager would need no record. The manager tracks only the page's own changes, so it can't undo an agent's tidy.
- Batch marks on moved stickies would reuse the batch list. A sticky holds one batch, so undoing the batch that added it would then miss it.

## Consequences

- An agent's tidy and its pivotal events undo as one step, like its batches.
- A summary reads each hotspot's and opportunity's event as the agent meant it.
- Each tidy that moves anything adds a record to the document, and the board keeps the newest 20.
- A pivotal event in the middle of a timeline moves every later sticky. The batch undoes that move.

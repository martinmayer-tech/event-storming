---
title: "ADR 0204: A pivotal event's stickies stack in its own column"
summary: "An agent batch and Tidy up stack a pivotal event's stickies in its own column, as a normal event's do, so each hotspot lines up with its pivotal event and the summary pairs them."
status: "accepted"
component: "board-model"
version: "0.29.0"
---
# ADR-0204 - A pivotal event's stickies stack in its own column

**Decided by:** agent. The human reported the misplaced hotspot on 2026-12-30 and asked for a fix. The agent chose the design.
**Date:** 2026-12-30

## Context

On the live board, an `add_stickies` batch linked a hotspot to the pivotal event "Workshop started" through `event`. The event sat at x 4492, and the hotspot landed at x 4703. Hotspots on normal events lined up with their event.

ADR-0200 sent a pivotal event's stickies below into a clear column after it, so its dashed line would run clear. Both `layoutBatch` and `planArrangement` followed that rule. Stickies above a pivotal event stayed in its column, so the two sides did not match.

ADR-0202 then let a link to a pivotal event reach across into that clear column. The clear column began where the next event's column would begin in a plain row. So a person read the hotspot as the next event's. A reader that trusted only the drawn column paired it with the next event too.

ADR-0199 draws each pivotal line under every sticky. A clear column therefore kept the line clear of nothing that mattered.

## Decision

### Agent batches

- A pivotal event's stickies below stack in its own column, at its x, as a normal event's do. Actors and external systems above it stay there too.
- A pivotal event's column is as wide as its widest sticky plus 8 pixels (`BATCH_GAP`), as any event's is. The next event starts after that. No clear column follows it.
- The seeded offsets of ADR-0200 still apply to every sticky.

### Tidy up and `arrange_board`

- Tidy up stacks a pivotal event's stickies above and below at its x, with 16 pixel gaps (`TIDY_GAP`).
- A pivotal event's column is as wide as its widest sticky plus 16. The next event starts after it.
- The tidy finds each sticky's nearest event by plain top-left distance. A pivotal event no longer reaches into the next column. A sticky at the start of the next column joins the next event.
- A second tidy writes nothing, and no sticky overlaps another.

### Event links

- A link to a pivotal event holds as for any event (`eventLinkHolds`). The sticky's left edge must lie from 24 pixels before the event to its right edge.
- A sticky that a person drags into the next column reads as unlinked, so the summary pairs it with the nearest event.
- `add_pivotal_event` with `after` still keeps the earlier event's column and its stacked stickies in place, and starts the new event past them.

### The dashed line

- The dashed line of a pivotal event runs behind its own stickies, as it already runs behind every sticky (ADR-0199).

### What this supersedes

- From ADR-0200, the clear column after a pivotal event in agent batches and in Tidy up, and the pivotal reach of the tidy's nearest event.
- From ADR-0202, the reach of a pivotal event's link into the start of its clear column.
- The rest of both decisions stands.

## Alternatives

- Keeping the clear column and widening the link reach further would keep the line clear. A person would still read the hotspot as the next event's, since it sits where that column starts.
- Moving stickies above a pivotal event into the clear column too would make both sides match. It would still put every pivotal sticky one column away from its event.
- Leaving a gap after the pivotal event without moving its stickies would mark the boundary. The dashed line already marks it, and the gap would loosen the dense wall of ADR-0200.

## Consequences

- A hotspot or an opportunity linked to a pivotal event lines up with it, and the summary names that event.
- A pivotal event's column steps like any other, so a wall with pivotal events packs a little tighter.
- Boards that an earlier batch or tidy laid out keep their clear columns. The summary and **Tidy up** read a sticky in an old clear column as the nearest event's, unless a connector links it. A person drags it back under its pivotal event to keep the pair.

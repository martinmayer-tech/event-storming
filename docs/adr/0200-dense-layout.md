---
title: "ADR 0200: A dense wall for agent batches, and a tight grid for Tidy up"
summary: "Agent batches place stickies close together along the timeline, each moved by a small seeded offset, so neighbours may overlap at an edge. Tidy up keeps a strict grid with small gaps and no overlap, and runs only on request. New pivotal events and the add form use the same small steps."
status: "partly superseded"
component: "board-model"
version: "0.1.0"
---
# ADR-0200 - A dense wall for agent batches, and a tight grid for Tidy up

**Decided by:** the human compared our boards with the pictures in "Introducing EventStorming" on 2026-12-29 and chose a looser agent layout. The agent chose the numbers below.
**Date:** 2026-12-29
**Status note:** ADR-0202 supersedes the reach of a term in Tidy up. A term joins an event only by a connector or a batch link, and else goes below the flow. ADR-0204 supersedes the clear column after a pivotal event and its reach in Tidy up. A pivotal event's stickies now stack in its own column. The rest of this decision stands.

## Context

Real EventStorming walls are dense and freeform. Stickies sit close together, and many overlap a little. Our boards left wide gaps around every sticky. An agent batch stepped 240 pixels per event and 180 per row, while a domain event is 160 by 100. Tidy up used the same grid. The add form spread people's stickies 240 across and 200 down.

The human said two things, in their own words:

- "The stickies can overlap as per the book images."
- "It doesn't stop them overlapping but all your examples have tons of space around them. The default shouldn't be to add space like it does now."

The human chose this option: agent batches place stickies close along the timeline, with small random offsets, and may overlap a little. Tidy up stays a strict grid with no overlap, and runs only when a person or an agent asks for it.

ADR-0199 still holds. A freeform timeline is the norm, lanes are optional, arrows are rare, and sticky text is short. Each pivotal event draws a dashed dark grey line across the whole board.

## Decision

### Agent batches

- Each event's column is as wide as its widest sticky, plus a gap of 8 pixels (`BATCH_GAP`). A plain column of domain events steps 168 pixels. A column with an external system or a policy steps 228.
- A pivotal event counts at its drawn size, 208 by 130 (`PIVOTAL_SIZE`). Its stickies below go into a clear column after it, as wide as the widest of them plus 8. A pivotal event with nothing below takes no clear column. The dashed line runs at the pivotal sticky's centre, so it stays clear of every neighbour.
- People and systems stack above their event, and every other linked kind below, as ADR-0197 set. Each sticky steps by its own height plus 8. An actor above an event sits 88 pixels higher, and a hotspot below sits 108 lower.
- A new batch starts after the rightmost event on the board, by that event's drawn width plus 8.
- Loose stickies of the main row run at least 432 pixels below the event row, which is 4 rows of 108. That keeps them past the reach of Tidy up, so a tidy leaves them loose. Loose stickies in a lane sit 8 pixels below the lane's lowest sticky.
- Lanes get 16 pixels of padding (`BATCH_LANE_PADDING`), and stacked lanes an 8 pixel gap (`BATCH_LANE_GAP`). A new lane fits its stickies, with one row and its padding as the least height, 132 pixels. An empty lane keeps the default 240.
- A frame leaves 16 pixels around the stickies it holds (`BATCH_FRAME_PADDING`). It measures each sticky by its drawn size, not by the widest kind.

### Seeded offsets

- After the grid places a batch, each sticky moves by a whole-pixel offset of up to 12 across (`BATCH_JITTER_X`) and 10 down or up (`BATCH_JITTER_Y`).
- The batch id seeds the offsets, with the sticky's index in the batch. A 32-bit FNV-1a hash feeds a mulberry32 step. The same batch on the same board gives the same wall, so tests stay stable. The pure layout adds no offset without a seed.
- Two neighbours overlap by 16 pixels at most across, which is 2 × 12 − 8, and 12 at most down. A sticky covers only an edge or a corner of another, never most of its text.
- The vertical offset stays under the lane padding, so a sticky never leaves its lane.
- A sticky with a given x and y keeps it exactly.
- Stickies take no angle. The scene has no per-sticky rotation, so the layout adds none.

### Tidy up and `arrange_board`

- Tidy up keeps a strict grid with no offsets and no overlap. Columns line up, each as wide as its widest sticky plus 16 pixels (`TIDY_GAP`). Stacks step by each sticky's height plus 16.
- A pivotal event counts at 208 by 130 in the tidy too, so no sticky overlaps it.
- A pivotal event reaches across to the start of its clear column when the tidy finds each sticky's nearest event. Its stickies below then stay with it on a second tidy, and a second tidy writes nothing.
- A label or a term joins an event only within 352 pixels, two plain columns of 176. The loose row sits at least 464 pixels below the event row, which is 4 rows of 116.
- Lanes keep the 16 pixel padding and the 8 pixel gap, and fit their stickies as new batch lanes do.
- Tidy up runs only when a person presses **Tidy up** or an agent calls `arrange_board`. Nothing else calls it.

### New pivotal events and the add form

- `add_pivotal_event` places a new event after the given or rightmost event, by that event's drawn width plus 8.
- The add form spreads people's new stickies over 5 columns from (40, 40), 176 pixels across and 116 down. A domain event fits its cell with a 16 pixel gap. A wider kind covers the edge of the next cell.
- Duplicates and the place beside a sticky keep their 24 pixel offsets.

### Agent guidance

- Every prompt, the method guide, and `add_stickies` say that a dense, slightly messy wall is normal. The layout packs stickies close, and some overlap at the edges.
- Agents call `arrange_board` only when people ask for a tidy board. Its description says so.

### What this supersedes

- The batch spacing of ADR-0194 and ADR-0197. Each event took a 240 pixel column, and each row 180 pixels. Lanes and frames took 40 pixels of padding, and stacked lanes a 20 pixel gap. Every pivotal event took an empty column.
- The Tidy up spacing of ADR-0197, which used the same grid.
- The rest of both decisions stands.

## Alternatives

- A uniform column of one domain event plus a gap packs tighter. A 220 pixel external system would then cover the end of its neighbour's text. A column as wide as its widest sticky keeps overlaps to the offsets.
- Random offsets with no seed look most natural. A re-run would then move every sticky, and tests could not check places.
- A small angle on each sticky would look more hand-placed. The scene has no per-sticky angle, and the text fit of ADR-0199 assumes upright shapes outside the diagonal kinds.
- A dense Tidy up with offsets would keep one look. The human wanted Tidy up to remove every overlap, so it stays strict.

## Consequences

- An agent batch of 15 events with two pivotal ones spans about 2,700 pixels, against about 4,000 before.
- Agent walls look hand-placed, and slight overlaps are normal. Tidy up gives a clean grid on request.
- Tests that read places from an agent batch allow for the offsets, or compute them with `seededOffset`.
- This ADR replaces part of ADR-0194 and part of ADR-0197.

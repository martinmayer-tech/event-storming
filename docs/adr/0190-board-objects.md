---
title: "ADR 0190: Pivotal events, lanes, labels, frames, and connectors"
summary: "A domain event can be pivotal and draws a named line across the board. Lanes, frames, and connectors live in their own Yjs roots, sync, export, and work over the REST API and the MCP tools. A label is a bare sticky kind."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0190 - Pivotal events, lanes, labels, frames, and connectors

**Feature:** 0000173-pivotal-events, with 0000174 and 0000182 in the same run
**Decided by:** the agent, from the nineteenth goal (ADR-0187)
**Date:** 2026-12-28T03:40:00Z

## Context

The nineteenth goal asks for a Big Picture workshop that follows the book "Introducing EventStorming" (ADR-0187). A long timeline needs structure to stay readable:

- The group marks the few events that split the story into chapters.
- Swimlanes separate parallel flows, such as one per actor.
- Headings and named areas group a part of the timeline.
- Arrows show which event leads to which.

The board held stickies only. It draws only what changes and what shows (ADR-0186), and any new drawing must keep that rule. Multi-select (ADR-0189) must keep working, and a group move must carry the new objects with it.

## Decision

### Pivotal events

- A sticky gains an optional `pivotal` flag. The model stores it only as `true`, and a patch of `false` deletes the key.
- The flag counts only on a domain event. A pivotal domain event draws at 1.3 times its size, under the style name "Pivotal event".
- A pivotal event draws a vertical line across the culled area at its centre, with its text pinned to the top of the view.
- The edit menu of a domain event has a **Pivotal event** toggle with `aria-pressed`. The **Pivotal events** dock panel lists each one in timeline order and centres the view on the one you pick.

### Labels

- A label is a twelfth sticky kind, `label`, last in `STICKY_KINDS`. It draws its text in bold at 22 px, with no card, no kind line, and no shadow.
- A label reuses every sticky path: drag, select, edit in place, undo, export, the REST API, and the MCP tools.
- No phase palette lists the label, and the legend leaves it out. The rail offers it under **Board structure** instead.

### Lanes and frames

- Lanes and frames live in their own Yjs roots, `lanes` and `frames`, keyed by UUID. A lane holds a name, a top, and a height. A frame holds a name, a place, and a size.
- Names follow the canvas name rule: 1 to 80 code points with no line break. Sizes run from 40 to 100,000.
- A canvas holds at most 50 lanes and 500 frames. The update check refuses a change past either cap.
- A new lane is 240 pixels tall. A new frame is 640 by 400 pixels. Both land in the middle of the view, named by their place in the list, such as "Lane 2".
- A lane draws a faint band across the culled area. Its name tab and resize handle stay pinned to the left of the view. A drag of the tab moves the lane, and a drag of the handle resizes it.
- A frame draws a body and a title bar above it. A drag of the title moves the frame with every sticky and frame wholly inside it, as one undo step. A drag of the corner handle resizes it.
- The model never stores what a frame holds. A drag reads the contents when it starts, so no stored list can go stale.
- A marquee selects a frame only when it holds the whole frame, title bar included. A group drag carries selected frames and their contents, and Delete removes selected frames.
- The **Structure** dock panel lists lanes and frames. Each row renames its entry in place, centres the view on it, or deletes it as one undo step.

### Connectors

- Connectors live in their own Yjs root, `connectors`, keyed by UUID. Each one joins a `from` sticky to a `to` sticky. A canvas holds at most 20,000.
- A sticky can't connect to itself. A second connector for a pair that is already joined, either way round, gives back the one it holds.
- With exactly two stickies selected, the selection bar offers **Connect** from the first sticky picked to the second. When a connector joins them, it offers **Remove the connector** instead. Each is one undo step.
- `deleteSticky` deletes the sticky's connectors in the same transaction. One undo brings both back.
- An arrow runs from the edge of one sticky to the edge of the other, with a head at the `to` end.

### Drawing

- Lanes, frames, and pivotal lines draw in one container behind the stickies. Arrows draw in a second container between that and the stickies.
- Each lane, frame, and arrow shows only while it overlaps the culled area of ADR-0186. A band, a line, or an arrow redraws only when its own data or the culled area changes.
- A drag redraws only the arrows and lines at the stickies it moves.
- The page reads each root again only after a change to that root. A sticky edit leaves the lane, frame, and connector lists as the same objects, and the scene skips them.

### Sync, file, and API

- The sync server checks each change to the new roots with the same rules, so a client can't store an invalid object.
- The canvas file stays at version 2. It gains optional `lanes`, `frames`, and `connectors` lists and the sticky `pivotal` flag. An import skips a held id and a connector with a missing end.
- The REST API gains 11 routes under `/api/v1/canvases/{canvasId}/` for lanes, frames, and connectors. The agent MCP server gains a tool for each, so it lists 27 tools.

## Consequences

- A group can mark chapters, split flows into lanes, group parts of the timeline, and draw cause and effect, all live and with undo.
- Agents read and change the structure through the same API as people.
- Deleting a sticky can now remove arrows too. The undo step restores them.
- The rail's kind tests read the **Sticky kinds** list, because the rail now also holds the **Board structure** list.

## Alternatives considered

- **Store frame members.** A stored list goes stale when someone moves a sticky out. Reading the contents at drag start always matches what people see.
- **Lanes, frames, and labels as sticky kinds.** A lane spans the whole board and a frame has two sizes, so neither fits the sticky shape. A label does, so only the label became a kind.
- **Connectors as a sticky field.** A list on each sticky makes a delete touch other stickies. A root of its own keeps each connector a single key.
- **Draw every arrow every frame.** It breaks the render-on-change rule of ADR-0186 on a large board.

---
title: "ADR 0189: Select many stickies and act on them as a group"
summary: "A marquee, Shift with a press, Ctrl+A, and the Stickies panel's checkboxes select many stickies. A selection bar moves, deletes, duplicates, and changes the kind of the group, and each group action is one undo step."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0189 - Select many stickies and act on them as a group

**Feature:** 0000172-multi-select
**Decided by:** the agent, from the nineteenth goal (ADR-0187)
**Date:** 2026-12-28T02:03:23Z

## Context

The nineteenth goal asks for a Big Picture workshop that follows the book "Introducing EventStorming". In that workshop people sort a long timeline, and they move, copy, and retag stickies in batches. The board selected one sticky at a time (ADR-0184), so each batch took one press per sticky.

The board also draws only when something changes (ADR-0186). A selection must keep that rule: a change of selection may redraw only the stickies that joined or left it.

## Decision

### Ways to select

- A left drag on empty board draws a marquee for a person with edit rights. On release, every sticky whose box the marquee touches joins the selection.
- Touch beats full containment. A long timeline often has stickies half out of view, and a touch lets a short drag take them.
- A drag shorter than 4 screen pixels counts as a press. It clears the selection, as before.
- Shift with a press on a sticky adds it to the selection or takes it out. That press starts no drag.
- Shift with a marquee adds to the selection. A marquee without Shift starts from an empty selection.
- Ctrl+A or Cmd+A on the Canvas view, or on the sticky list, selects every sticky. Escape on the Canvas view clears the selection.
- Each row of the **Stickies** list has a checkbox. Shift with a click on a checkbox selects every row from the last row a click changed. A **Select all** checkbox above the list selects every sticky or clears them, and shows a mixed state for part of the list.

### Panning

- The right and middle buttons, the wheel, and the arrow keys still pan, as ADR-0177 set out.
- A left drag on empty board no longer pans for a person with edit rights. It draws the marquee instead.
- A viewer has no selection, so a viewer's left drag still pans.

### Group actions

- A drag of any selected sticky moves the whole group by one offset. The drop writes every position in one transaction.
- A press with no drag on one sticky of a group selects that sticky alone.
- A selection of two or more shows a bar under the top bar. It shows the count, such as "3 selected", and the kind picker of ADR-0188. It has **Duplicate**, **Delete**, and **Clear selection** icon buttons (ADR-0185).
- The kind picker reads "Mixed kinds" when the kinds differ, and offers the phase's kinds plus each selected sticky's own kind.
- Duplicate copies each sticky a grid step down and to the right, and the copies take the selection.
- Delete or Backspace on the Canvas view removes the whole selection. One selected sticky keeps the edit menu and its single-sticky paths.

### Undo

- The page's undo manager gains group steps beside single deletes (ADR-0056). Each group move, delete, duplicate, or kind change is one step.
- Ctrl+Z or Cmd+Z reverts the latest step. The **Stickies** panel's undo button names it: "Undo delete", "Undo move", "Undo duplicate", or "Undo kind change".
- An undo of a group step selects the stickies it brought back or changed. An undo of a single delete still focuses the restored sticky's **Edit** button (ADR-0056).
- Single-sticky drags, edits, and kind changes stay out of the stack, as before.

### Drawing

- The page holds the selection as a set of ids. One empty set object stands for no selection, so clearing an empty selection changes nothing.
- The scene redraws the edge of each sticky that joined or left the selection, and no other. A newly drawn sticky reads its edge from the set.
- The marquee is one rectangle above the stickies. A pointer move redraws that rectangle only, and the scene finds the touched stickies once, on release.
- A group drag moves only the selected nodes on each pointer move. No sticky takes a hover or a press during a marquee.

## Consequences

- People sort, copy, and retag a part of the timeline in one action, and undo it in one step.
- A person with edit rights pans with the right button, the middle button, or the wheel. A left drag on empty board selects.
- A selection of every sticky on a full canvas redraws every edge once. Later changes redraw only the difference.
- The browser specs that panned with a left drag on empty board now use the right button.

## Alternatives considered

- **Select on full containment.** It needs a larger drag on a crowded timeline, and a sticky half out of view can't join.
- **Space with a left drag to pan.** It adds a mode to learn. The right button, the middle button, and the wheel already pan.
- **A group bounding box with handles.** Resize means nothing for stickies, so the per-sticky edge shows the selection well enough.
- **Undo every single move and edit too.** That widens the undo stack well past this row and changes ADR-0056. It can follow as its own row.

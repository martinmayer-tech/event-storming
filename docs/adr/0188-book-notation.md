---
title: "ADR 0188: Book notation, a kind picker with icons, and kind guides"
summary: "Hotspots turn purple, and opportunity, value created, and value destroyed join every phase. The Stickies panel picks a kind from a list with icons, and each rail button explains its kind in a tooltip."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0188 - Book notation, a kind picker with icons, and kind guides

**Feature:** 0000171-book-notation
**Decided by:** the agent, from the nineteenth goal (ADR-0187) and two requests from the human on 2026-12-28
**Date:** 2026-12-28T00:38:34Z

## Context

The nineteenth goal asks for a Big Picture workshop that follows the book "Introducing EventStorming". Its first row brings the board's notation in line with the book:

- The book draws hot spots in purple or magenta. The board drew them in neon pink, close to the pink of an external system.
- The book pairs each problem with an opportunity, on a green sticky, in the problems and opportunities step.
- An optional step marks the places that create value and the places that destroy it, on small green and red stickies.

The human asked for two more changes on 2026-12-28:

- The kind list in the **Stickies** panel should show each kind's icon to the left of its name.
- Each kind button on the tool rail should explain its kind on hover: what it means, how to name it, and its colour.

## Decision

### Three book kinds

- `STICKY_KINDS` gains `opportunity`, `value-created`, and `value-destroyed`, after `hotspot`. Every stored kind keeps its place.
- Big Picture, Process Modelling, and Software Design all offer the three kinds.
- The canvas file, the REST body checks, the OpenAPI `StickyKind` enum, and the MCP sticky tools accept them. Each reads `STICKY_KINDS`, so only the OpenAPI enum needed an edit.
- Value is two kinds, not one kind with a sign in its text. The sign then shows in colour, size, and name, and the board, the file, and agents need no text parsing.

### Colours and shapes

| Kind | Fill | Size (px) | Outline | Contrast with the text |
|------|------|-----------|---------|------------------------|
| Hotspot | `#d65cff` | 120 by 120 | square turned 45 degrees | 5.66:1 |
| Opportunity | `#4cd17a` | 120 by 120 | square turned 45 degrees | 8.87:1 |
| Value created | `#b5e550` | 140 by 80 | rounded corners | 11.84:1 |
| Value destroyed | `#ff6b6b` | 140 by 80 | rounded corners | 6.27:1 |

- The hotspot's hue sits at 286 degrees, 50 degrees from the external system's pink. Its chroma is more than twice the policy's lilac.
- The aggregate stays the teal octagon, as the human decided for this goal.
- Each pair of book kinds shares a shape, so a problem and an opportunity read as a matched pair. The first eight kinds keep their own outline and size (ADR-0025).
- Each pair differs in lightness by at least 1.5:1. A person who can't tell green from purple or red still tells the pair apart. Each sticky also names its kind above its text.

### Pain points

- The panel lists hotspots and opportunities together, in reading order.
- Each item starts with the kind swatch and the kind name, as in "Opportunity: Self-service returns".
- A blank item reads "Untitled", after the kind name. With neither kind on the board, the panel reads "No hotspots or opportunities yet".

### The kind picker

- A native `select` can't show an icon in an option, so `KindPicker` replaces it in the **Stickies** palette and in the edit form.
- It follows the select-only combobox pattern of the WAI-ARIA Authoring Practices. A button with role `combobox` controls a `listbox`, and focus stays on the button.
- The button and each option show the tool rail's swatch, at the rail's scale and edge, to the left of the kind name.
- Keys:
  - ArrowDown, ArrowUp, Enter, or Space opens the list on the chosen kind.
  - Home and End open it on the first or last kind.
  - In the open list, arrows, Home, and End move, and Enter or Space chooses.
  - Letters typed within 500 ms search the names. Space within that time joins the search.
  - Tab chooses the active kind and moves on. Escape closes the list with no change, and stops there, so the panel or form stays open.
- A press opens the list, and a press on an option chooses it. Leaving the button closes the list.
- The edit menu on the board keeps its native select. It already shows the chosen kind's swatch beside it, and the human asked about the panel only.

### Kind guides on the rail

- `KIND_GUIDES` holds two or three lines per kind: its meaning, how to name it, and its colour and shape. The text is the project's own and quotes no book.
- A domain event takes the past tense, as in "Order placed". A command takes the imperative, as in "Place order".
- Each rail button shows its guide through the shared tooltip of ADR-0185, on hover and at once on keyboard focus.
- The guide opens to the right of the rail, centred on the button, so it covers no other kind. A narrow window, where the rail runs along the bottom, falls back to above or below.
- The guide keeps its line breaks, in a wider tooltip.
- The ADR-0185 tooltip repeats a button's name, so screen readers skip it. A guide adds new facts, so each button also points to the same text with `aria-describedby`.
- The button loses its old `title`, which said that a press or a drag adds the kind. The rail's layout and ADR-0183 already show both.

### Tests

- The keyboard spec's board screenshot already hides the tooltip (ADR-0185), so the rail guides leave it stable.
- `chooseKind` and `kindNames` in `src/e2e/auth/board.ts` drive the picker for every spec. While the list is open, the label finds both the button and the list. The helpers narrow it to the combobox.
- The perf seed keeps the first eight kinds, 250 of each. The paired perf numbers stay comparable with runs before this change.

## Consequences

- Big Picture offers seven kinds, so the rail grows to seven buttons. Software Design offers eleven, and the rail scrolls in a short window.
- An older client reads a book kind as a domain event (ADR-0007). It keeps the kind when it edits the text.
- A canvas file with a book kind fails to import on a server from before this change.
- Specs that chose a kind with `selectOption` now use `chooseKind`.

## Alternatives considered

- One `value` kind, with "+" or "-" at the start of its text. The colour would then depend on the text, and agents would need to parse it.
- A `select` with a swatch beside it, as the edit menu has. It shows only the chosen kind's icon, not one per option, which the human asked for.
- A full colour change for opportunity, apart from the read model's green. The book uses green for both. The shape and the kind name keep them apart.

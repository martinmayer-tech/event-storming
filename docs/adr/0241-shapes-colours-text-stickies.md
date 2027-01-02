---
title: "ADR 0241: A shape library, a named palette, free text, and plain stickies"
summary: "Eight shapes with centred text, a palette of twelve named colours, free text with a font size, and plain stickies as items, so a retro or a brainstorm needs no EventStorming kind."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0241 - A shape library, a named palette, free text, and plain stickies

**Feature:** 0000234-shape-library, with 0000236-text-and-plain-stickies
**Component:** canvas-web
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T07:03:53Z

## Context

Rows 0000234 and 0000236 ask for shapes in any colour with text inside, free text anywhere, and plain stickies in any colour. Miro and FigJam offer a short named palette, not a free colour wheel, on stickies and shapes. A `label` sticky kind already draws bold free text as board structure (ADR-0190).

## Options for colour

1. **Any hex colour.** It needs a colour picker, and text can turn unreadable on a mid-tone fill.
2. **A palette of named colours.** Each name maps to a fill and a text colour that reads on it. The server checks a short list.

## Options for plain stickies

1. **A new sticky kind with a colour field.** It would enter the legend, the format guide, reports, and about 50 kind tables.
2. **An item of type `sticky`.** It draws as a coloured square with a shadow and stays out of the EventStorming rules.

## Decision

- The palette has 12 names: `yellow`, `orange`, `red`, `pink`, `purple`, `blue`, `navy`, `teal`, `green`, `grey`, `black`, and `white`. Each has a fill and a text colour with a contrast of at least 4.5 to 1.
- The shape library has 8 shapes: `rectangle`, `rounded`, `circle`, `diamond`, `triangle`, `hexagon`, `star`, and `arrow`. A circle takes its box, so a wide box draws an ellipse.
- A shape draws its fill, a thin dark edge, and its text centred and wrapped inside the box.
- Free text is an item of type `text` with a font size from 12 to 120. The `label` kind stays for EventStorming structure.
- A plain sticky is an item of type `sticky`, 160 pixels square by default, yellow by default.
- The tool rail gains a **Draw** group: Select, Pen, Highlighter, Eraser, Shape, Text, and Sticky note. A toolbar shows the palette and, for shapes, the library.
- A double click, or a double tap, on a shape, a text, or a plain sticky opens its text in place.

## Consequences

- A team can run a retro or sketch a flow with no EventStorming kind.
- The server checks a colour against 12 names, and text reads on every fill.
- Nobody can pick a colour outside the palette.
- Plain stickies take no vote until a later bundle extends votes to items.

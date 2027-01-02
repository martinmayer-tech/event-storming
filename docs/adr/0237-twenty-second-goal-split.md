---
title: "ADR 0237: The twenty-second goal in ten bundles"
summary: "The backlog comes first, then a general item model, then the Miro and FigJam areas in the order their needs build on each other, and last a phone and browser sweep and a gap check."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0237 - The twenty-second goal in ten bundles

**Feature:** 0000231-touch-cursor-centre
**Component:** canvas-web
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T06:18:50Z

## Context

On 2027-01-02 the human set the twenty-second goal:

```text
fix all backlog entries and improve towards Miro and Figjam feature set. be ambitious.
```

The goal lists seven areas. Today the board holds stickies, lanes, frames, and connectors. It has no general item for a shape, a drawing, an image, or free text.

## Options for the split

1. **One bundle per area, in the goal's order.** Drawing, text, and layout would each invent an item store. Later bundles would rework them.
2. **An item model first, then the areas by what they need.** Shapes, drawings, and text land on one model. Later areas then work on every item kind.
3. **Many small bundles of one or two features.** Each PR would run the full CI, which the human asked to avoid (batch before CI).

## Decision

The agent chose option 2, with ten bundles:

1. The backlog: 0000231 and 0000232.
2. Items and drawing: the item model, shapes, the pen, and free text (0000233 to 0000236).
3. Connectors and snapping (0000237 to 0000240).
4. Navigation and organisation: minimap, mind map, search, and tags (0000241 to 0000244).
5. Rich content: rich text, images and files, link previews, tables, and the line paste (0000245 to 0000249).
6. Comments and presence: threads, mentions, cursor chat, stamps, and summon (0000250 to 0000253).
7. Sharing and presenting: private mode, a public view link, slides, and a template gallery (0000254 to 0000257).
8. Export and import: SVG and CSV out, CSV in, and the cross-board clipboard (0000258 to 0000261).
9. AI help through the MCP server and the agent API (0000262 to 0000264).
10. A phone and browser sweep, and a gap check against Miro and FigJam (0000265 and 0000266).

Search and tags sit in bundle 4, since comments and export read tags. Comments come after rich content, so a comment takes links and mentions.

## Consequences

- Each bundle is one branch and one PR.
- A bundle may add, split, or drop its own rows when a feature teaches the agent something. The roadmap change log records each change.

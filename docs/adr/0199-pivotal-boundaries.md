---
title: "ADR 0199: Pivotal boundaries across the whole board, text that fits each sticky, and a freeform norm"
summary: "Each pivotal event draws a dashed dark grey boundary line across the whole board, in place of the book's tape. The header strip of ADR-0198 goes. Sticky text fits its shape, diagonal stickies turn their text, and agent guidance keeps lanes, arrows, and sticky text sparse."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0199 - Pivotal boundaries across the whole board, text that fits each sticky, and a freeform norm

**Decided by:** the human, after a look at the live board on 2026-12-29. The agent chose the details below.
**Date:** 2026-12-29

## Context

ADR-0198 added a Pivotal events lane: a fixed strip under the top bar with labels and faint phase shading. The strip did not follow the book. "Introducing EventStorming" has no lane for pivotal events. A pivotal event stays in place on the timeline and marks the move from one business phase to the next. On a wall, the facilitator puts coloured tape under each pivotal sticky, and the tape works as the boundary between phases. Online, the pivotal sticky is larger.

The human gave their reasons in their own words, in four steps:

- "follow the book but we don't need to bind to physical limitations. Dashed dark grey line is fine."
- "swimlanes are optional and not the norm. Look at the various pictures in the book. Most boards are chaotic and freeform. Arrows are also not overused. The idea is to capture the flow of an application and processes around it."
- "Ensure text stays on the stickies and doesn't leak off them. Notice the diagonal stickies also rotate the text to match."
- "keep sticky text concise to mitigate issues"

The human first accepted a coloured tape mark under each pivotal sticky, then took it out. The dashed line stands in for the tape. The human also dropped arrows from a pivotal event to a frame.

## Decision

### Boundary lines

- The header strip, its phase shading, and its edge marks go. The Pivotal events panel stays as the list of pivotal events in timeline order. A click on an entry centres the view on that event.
- Each pivotal event draws a dashed vertical line at the horizontal centre of its sticky. The line runs from the top to the bottom of the culled area, so it spans the whole board, above and below the sticky. A freeform board with no lanes gets the same line as a board with lanes.
- The line uses the muted text token, `#5b616b`, a dark grey that reads as a boundary and never as an error. It is 2 screen pixels wide at any zoom, with 10 pixel dashes and 6 pixel gaps, so it reads at 25 percent zoom.
- The dashes keep their place on the canvas, so a pan never makes them crawl. The line redraws only when its sticky moves, the culled area changes, or the zoom changes.
- The line sits under the stickies and takes no press, so a click on a sticky still selects it.
- No coloured strip sits under a pivotal sticky, and no coloured line marks it. The dashed line is the book's tape, by the human's decision. The larger pivotal sticky of ADR-0190 stays.
- The board summary keeps its phase spans: "before A", "A to B", and "after B".

### Lane titles

- Each lane tab starts 12 pixels right of the tool rail's measured right edge. A rail that grows, as one with a scroll bar does, pushes the tabs right. The tab never starts left of its old place, 112 screen pixels from the view's left edge.

### Text that fits each sticky

- The fit rule wraps at word ends and breaks any word wider than the room. If the lines are taller than the room, the font shrinks one pixel at a time, from 14 down to 10. A bare label shrinks from 22 down to 14. If the text still does not fit, the last line that fits ends with an ellipsis.
- The room is the shape's own frame with 8 pixels of padding. It stays clear of the arrow tip, the hexagon points, the octagon corners, and the cut top. The kind line takes the top 18 pixels. A 14 pixel row at the foot stays free for the author's name and the pin avatars. The row stays free when neither shows, so text never moves.
- The line height is 1.2 times the font size, set on the text style, so the rule and the drawing agree. The rule measures with a 2D canvas where the browser has one.
- The sticky's data, the edit form, the Stickies panel, and the accessible labels keep the full text. Only the drawing fits it.

### Diagonal stickies

- The hotspot and the opportunity lay out their labels in the shape's own unrotated square. Both labels then turn 45 degrees with the shape. The text gets the square's full width, 104 pixels, in place of a small upright square inside it. The technology note tag turns with them.
- The hit area, the selection outline, and the in-place edit field stay as they were.

### Agent guidance

- The MCP prompts and the method guide treat pivotal events and lanes apart. A freeform timeline of events is the norm. An agent adds lanes only when the people ask for them, or when several flows clearly run side by side.
- An agent adds connectors rarely, only where an arrow says something the timeline cannot. Lanes, frames, and connectors stay as tools.
- Every prompt, the method guide, `add_sticky`, and `add_stickies` ask for short sticky text. A domain event takes two to five words in the past tense, such as "Order placed". Other kinds take a short phrase of up to about eight words. Detail goes in a note or a glossary sticky.
- The product sets no hard limit on sticky text. People may still write more, and the fit rule keeps it on the sticky.

## Alternatives

- A coloured tape strip under each pivotal sticky copies the wall. The human said the app need not copy a wall's physical limits, and the dashed line already marks the boundary.
- A line from the bottom of the sticky down, as ADR-0197 drew, leaves the area above the sticky open. A boundary between phases splits the whole board.
- Arrows from a pivotal event to a frame follow the book's online advice. The human dropped them, since the book uses arrows sparingly.
- A hard cap on sticky text would stop overflow at the source. It would also refuse text people want to write, and the fit rule already handles it.
- Upright text in a diagonal sticky reads without a head tilt. It fits only a small inner square, and a real sticky turned on its corner turns its text too.

## Consequences

- The board follows the book: pivotal events mark boundaries in place on the timeline, and no strip floats above it.
- A board with no lanes reads as complete. Agents stop adding lanes and arrows by habit.
- Long text never leaves its sticky. Very long text shows an ellipsis, and the edit form shows the rest.
- ADR-0198 no longer describes the lane or its shading, and this ADR replaces those points.

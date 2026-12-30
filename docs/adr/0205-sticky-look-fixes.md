---
title: "ADR 0205: The author's name turns with a diamond, Agent: replaces the spark, and the aggregate turns pale teal"
summary: "On a hotspot or opportunity, the author's name and the pins turn with the diamond along its lower edge. An agent's sticky reads Agent: and its token name, with no spark. The aggregate is a pale teal octagon with a darker teal edge."
status: "accepted"
component: "canvas-web"
version: "0.51.0"
---
# ADR-0205 - The author's name turns with a diamond, Agent: replaces the spark, and the aggregate turns pale teal

**Decided by:** the human asked for all three changes on 2026-12-30, after a look at the live board. The agent chose the geometry and the exact colours.
**Date:** 2026-12-30

## Context

The board draws a hotspot or an opportunity as a 120 pixel square turned by 45 degrees. Its text turns with it (ADR-0199). The author's name of ADR-0197 did not turn. It sat flat at the bottom of the sticky's bounding box, under the diamond's bottom corner and outside the shape. The human saw this on the hotspot "When does it expire?".

The agent spark of ADR-0195 is a 16 pixel star in a dark disc in the bottom-left corner. People can't tell what it means. The human asked to remove it and to write "Agent: " in front of the name instead.

ADR-0177 made the aggregate a strong teal, `#2ec4b6`. The human asked for a very pale, washed-out teal, like the soft sticky colours in the book.

## Decision

### Marks along the bottom edge

- The author's name and the pin avatars sit in the shape's own frame, along its bottom edge, inside it.
- On a hotspot or opportunity, that frame turns with the square. The name runs along the diamond's lower-left side, 15 pixels in from it. The pins sit at the far end of the same side, beside the bottom corner, and turn too.
- `badgeLook.ts` in board-model holds the geometry: `shapePoint`, `nameSpot`, and `pinSpots`. The scene and the image renderer of ADR-0203 both read it.
- The name clips to the width of the shape's own frame, so a diamond's name fits its 120 pixel side.
- An upright sticky keeps its name and pins where they were.

### Marks that stay flat

- The resolved hotspot's tick stays in the bottom-right corner of the box. It reads as a tag outside the shape, and the turned pins now take the bottom of the diamond.
- The vote tag stays outside the top-left corner, and the rephrase flag and the validated tick stay in the top corners. None of them sits on the bottom edge.

### The agent's name

- No sticky draws the agent spark, in the app or in a board image. `AGENT_NAME_X` is gone, so an agent's name starts at the normal 6 pixel inset.
- An agent's line reads "Agent: " and the token name, such as "Agent: Claude".
- When a long token name clips, the line keeps the prefix and ends in an ellipsis.
- When the page doesn't know the token name, the line reads "Agent" alone. A name that already starts with the word "Agent" takes no second prefix.
- With author names off, an agent's sticky draws no badge at all.

### The aggregate colour

- The aggregate fill is `#c4ece6`, a pale teal. The octagon stays.
- A sticky style may now carry an `edge` colour. The aggregate's is `#7cc9bf`, a thin, darker teal at full alpha. Every other kind keeps the grey outline at 35% alpha.
- The board, the board image, the tool rail, the legend, and the home page preview all draw the same fill and edge.
- The text colour `#1a1a1a` reaches about 13.7:1 on the new fill, well above the 4.5:1 that WCAG 2.2 AA asks. The edge is decorative, since the kind name and the octagon identify the kind.

### What this supersedes

- From ADR-0195, the agent spark. Its other parts stand.
- From ADR-0177, the teal fill `#2ec4b6`. The octagon and the right-drag pan stand.
- From ADR-0197, the agent's name beside the spark. The rest stands.

## Alternatives

- Turning the whole badge layer with the shape would also turn the corner marks. The vote tag and the resolved tick would then sit over the text or outside the diamond's points.
- Centring the name flat inside the diamond's bottom half would avoid the turn. It would read against the turned text above it, and its room would shrink fast towards the corner.
- Keeping the spark beside the prefix would mark agents twice. The human asked to remove it.
- A pale teal with no edge would fade into the white board and sit close to the glossary's pale blue-grey.

## Consequences

- A hotspot's or opportunity's name and pins read along the same side as its text, in the app and in exports.
- A person reads at a glance that an agent wrote a sticky, with no mark to learn.
- The aggregate reads as a soft card, like the book's sticky colours. Its darker edge keeps it apart from the board.
- Any mark on the bottom edge reads its place from `badgeLook.ts`, so the scene and the image keep in step.

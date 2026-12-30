---
title: "Backlog Entry: 0000203 - Sticky look fixes: diamond author name, Agent: prefix, pale teal aggregate"
summary: "Replace the agent spark with an Agent: prefix on the name. On a hotspot, which the board draws as a turned diamond, the author's name and the agent mark sit flat under the diamond's bottom corner. They should turn with the diamond and sit along its lower edge, in the app and in board images."
status: "open"
priority: "high"
theme: "canvas"
---
# Backlog Entry: 0000203 - Sticky look fixes: diamond author name, Agent: prefix, pale teal aggregate

**Source feature:** none

**Source phase:** none (human report on the live board)

**Deferral source:** human request

**Date filed:** 2026-12-30

---

## Problem

The board draws a hotspot as a diamond, with its text turned to match (ADR-0199). The author strip does not turn. `drawAuthorName` in `src/canvas-web/src/authorBadges.ts` places the name flat at the bottom of the sticky's box. On a diamond, that puts the name and the agent mark level under the bottom corner, outside the shape. The human saw this on the live board on 2026-12-30, on the hotspot "When does it expire?".

The agent spark (ADR-0195) is a 16-pixel star in a dark disc. People can't tell what it means. On 2026-12-30 the human asked to remove it and write "Agent: " in front of the name instead.

The aggregate fill is a strong teal, `#2ec4b6` (ADR-0177). On 2026-12-30 the human asked for a very pale, washed-out teal, like the soft sticky colours in the book.

## Suggested Action

- Change the aggregate fill in `src/board-model/src/image/stickyStyles.ts` to a very pale teal, near `#c4ece6`. Keep the octagon.
- Give the octagon a thin, slightly darker teal edge, near `#7cc9bf`. It then stands out on the white board and apart from the pale glossary sticky.
- Check text contrast on the new fill (WCAG 2.2 AA). Update the test in `src/canvas-web/test/sticky-styles.test.ts`, and the swatch in the tool rail and the legend.
- Record the colour in an ADR that supersedes the fill in ADR-0177, and update `docs/design/claude-design-brief.md`.

- Remove the agent spark from stickies, in the app and in board images. Drop `AGENT_NAME_X`, so an agent's name starts at the normal inset.
- Write "Agent: " in front of the token name on a sticky an agent wrote, such as "Agent: Claude". Keep the prefix when `authorLine` clips a long name.
- Record the change in an ADR that supersedes the spark part of ADR-0195. Check the tutorial, docs, and tool text for mentions of the spark.
- On a hotspot, turn the author's name with the diamond, and place it along its lower edge, inside the shape.
- Apply the same rule to the pin avatars and any other badge that sits on the bottom edge, or record why one stays flat.
- Share the geometry through `board-model/image/badgeLook.ts`, so the board image draws the same turned strip (ADR-0203).
- Keep other kinds as they are.
- Add unit tests for the turned geometry and a screenshot check of a hotspot in the app and in a board image.

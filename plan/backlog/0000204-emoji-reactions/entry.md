---
title: "Backlog Entry: 0000204 - Emoji reactions on stickies"
summary: "People want to react to a sticky with an emoji, as in Miro. Each sticky shows its reactions with counts along its bottom edge, turned with the diamond on a hotspot, in the app and in board images."
status: "open"
priority: "high"
theme: "canvas"
---
# Backlog Entry: 0000204 - Emoji reactions on stickies

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-30

---

## Problem

A person can vote during a dot vote and pin a sticky to show interest. Neither lets people react to a sticky quickly at any time, as they can in Miro. People who agree, disagree, or find a sticky funny or worrying have no light way to say so without adding a sticky.

## Suggested Action

- Add a reaction control to a selected sticky. It opens a small picker with a short set of emoji, such as 👍, 👎, ❤️, 😂, 😮, ❓, and 🔥.
- Store reactions per person in the board document, in their own root like votes and pins. One person gives each emoji at most once per sticky, and a second click removes it.
- Show each emoji with its count in small pills along the sticky's bottom edge. Hover or focus names who reacted. Clicking a pill adds or removes your reaction.
- On a hotspot, turn the pills with the diamond and place them along its lower edge, inside the shape. Reuse the turned geometry from 0000203.
- Keep the pills clear of the author name, the pin avatars, and the vote badge. Collapse to the top emoji and a "+N" when the sticky is too narrow.
- Draw reactions in board images through the shared badge look (ADR-0203).
- Let agents read reactions in `get_sticky` and the summary. Decide in the ADR whether agents may react.
- Respect view-only access and the facilitator's controls, such as hiding reactions during a dot vote.
- Add unit tests for the store and the geometry, an end-to-end test of reacting, and screenshots of a normal sticky and a hotspot.

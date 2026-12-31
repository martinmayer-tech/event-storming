---
title: "Backlog Entry: 0000219 - Voice icons on the board"
summary: "Each person in nearby voice shows as an icon with their first name. The icon is their voice position for voice and nearby chat, and others see it move."
status: "open"
priority: "high"
theme: "collaboration"
---
# Backlog Entry: 0000219 - Voice icons on the board

**Source feature:** 0000207-proximity-voice

**Source phase:** none (human request)

**Deferral source:** human request on 2026-12-31

**Date filed:** 2026-12-31

---

## Problem

The page sends the centre of the view as a person's voice position, and nobody can see it. People can't tell who is near them, or why a voice sounds quiet. Looking at another part of the board also moves a person out of their conversation.

## Suggested Action

- Show each person in nearby voice as a person seen from above, with their first name below, or their username.
- Send the icon's spot to the proximity service and use it for nearby chat, in place of the view centre.
- Let people drag the icon or move it with the arrow keys, and never move or select a sticky.
- Ease icons on every page, and place a new icon in the view beside the others.
- Add **Move voice**, an edge marker for an icon out of view, and colours chosen per viewer.
- Draw a facing cone whose lines light by loudness, fed by the proximity SDK's speaking list once the pin moves.
- Add a stereo test sound and a tip to use wired headphones in the **Voice** panel.

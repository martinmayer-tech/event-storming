---
title: "ADR 0177: Right-drag pan and the aggregate octagon"
summary: "A right or middle drag pans the board from anywhere, and the aggregate draws as a teal octagon."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0177 - Right-drag pan and the aggregate octagon

**Feature:** 0000162-right-drag-pan-and-aggregate
**Decided by:** the human, with the agent
**Date:** 2026-12-27T05:05:00Z
**Status note:** ADR-0205 supersedes the teal fill. The aggregate is now a pale teal `#c4ece6` with a thin, darker teal edge `#7cc9bf`. The octagon and the right-drag pan stand.

## Context

A person could pan only with a left drag on empty canvas. On a full board, empty canvas is hard to find. The human asked to move around the board as in Miro, with a right drag.

The aggregate and the actor both drew as yellow rectangles (ADR-0006 and ADR-0025). The human asked for an aggregate that stands apart from the actor.

## Decision

- The stage starts a pan on the left, middle, or right button. `isPanButton` holds the rule.
- A sticky keeps only the left button. A right or middle press on a sticky reaches the stage, so it pans for editors and viewers alike.
- The canvas calls `preventDefault` on `contextmenu`, so the browser menu stays closed on the board.
- The canvas calls `preventDefault` on a middle-button `mousedown`, so the browser starts no autoscroll.
- The aggregate takes a new `octagon` outline. It keeps its 220 by 160 box and cuts each corner by 28 px at 45 degrees.
- The cut is 17.5% of the short side. A smaller cut read as a rounded corner, and a larger one shortened the long sides.
- The labels and the "T" tag move in by 14 px, so they clear the cuts.
- The aggregate fill becomes teal `#2ec4b6`. The text stays `#1a1a1a`, at a contrast of about 8:1.

## Alternatives Considered

- A modifier key, such as Space and drag. Miro users expect the right button, and a key needs a hand on the keyboard.
- A regular octagon on a square box. It changed the aggregate's size, and the human wanted the long sides kept.

## Consequences

- The board has no right-click menu. A custom menu would need its own decision.
- ADR-0006 and ADR-0025 still name a pale yellow rectangle for the aggregate. This record replaces that row.

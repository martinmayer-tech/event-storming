---
title: "Requirement: REQ-002 - Palette and legend"
summary: "The kind palette, the legend, and the drawing of each kind on the canvas page."
status: "active"
version: "0.2.0"
---
# Requirement: REQ-002 - Palette and legend

**Feature:** 0000002-eventstorming-stickies
**Source:** US-002
**Priority:** must-have

## User Story

As a facilitator, I pick a sticky kind and read a legend, so that the map follows EventStorming notation.

## Functional Requirements
- A `select` labelled "Sticky kind" lists the eight kinds by display name, in legend order. It starts on "Domain event".
- "Add sticky" adds a sticky of the selected kind.
- A list labelled "Legend" names each kind, with a swatch of its colour and its shape.
- One style table maps each kind to its fill, width, height, and rotation, as ADR-0006 sets them. The legend and the PixiJS scene both read it.
- The scene draws each sticky in the colour and size of its kind. It draws a hotspot as a square turned 45 degrees, with upright text.
- Each sticky shows its kind name above its text, on the canvas and in the "Stickies" list. Colour is never the only cue.
- A stored kind outside the eight ids draws with the domain-event style and name (risk R-003).
- The text colour `#1a1a1a` reaches a contrast ratio of 4.5:1 or more on every fill.

## Acceptance Criteria
- [ ] AC-1: The palette sets the kind
  - Given an empty canvas
  - When the facilitator selects "Command", types "Place order", and presses "Add sticky"
  - Then the "Stickies" list shows one item with "Command" and "Place order"
  - And the document holds the sticky with the kind `command`
- [ ] AC-2: The legend names every kind
  - Given the canvas page
  - When the facilitator reads the list labelled "Legend"
  - Then it names the eight kinds in legend order, from "Domain event" to "Hotspot"
  - And the "Sticky kind" select shows "Domain event"
- [ ] AC-3: Each style is legible
  - Given the style table
  - When a test reads the style of each kind
  - Then each fill, size, and rotation matches ADR-0006
  - And `#1a1a1a` text reaches a contrast ratio of 4.5:1 or more on each fill

## Dependencies
- REQ-001

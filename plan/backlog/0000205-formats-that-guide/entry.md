---
title: "Backlog Entry: 0000205 - Workshop formats that guide the work"
summary: "The workshop format only filters the add palette. Make each format guide people and agents through its own steps, grammar, and checks, and lead the board from Big Picture to Process Modelling to Software Design."
status: "open"
priority: "high"
theme: "workshop"
---
# Backlog Entry: 0000205 - Workshop formats that guide the work

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-30

---

## Problem

The workshop format (ADR-0198) filters the add palette, changes the tutorial steps, and names itself in the board summary. Nothing else changes. Agents can add any kind in any format, and a switch of format shows no visible change. On 2026-12-30 the human switched a live board through all three formats. The human then asked why the format is a mode at all. The book treats the three formats as different workshops, with their own questions and outcomes. The app gives no guidance through them.

## Suggested Action

- Give each format a short list of steps, shown in a guide panel that people can follow or hide:
  - Big Picture: chaotic exploration, enforce the timeline, pivotal events, people and systems, hotspots, walk-through, vote.
  - Process Modelling: pick a flow and add the command before each event. Add the actor or system behind it, the read model it needs, and the policy after it.
  - Software Design: group commands and events into aggregates, draw bounded contexts as frames, and check each aggregate's rules.
- Show a legend with the grammar of the current format, such as actor, command, aggregate, event, and policy.
- Add wrap-up hints per format to the board summary and the app. Examples are "12 events have no command" and "3 policies lead to no command".
- When people finish a format's steps, suggest the next format. Never switch it without a person's choice.
- Warn softly when a sticky kind is outside the format. Never block the sticky.
- Steer agents by format: the MCP prompts, the method guide, and the `add_stickies` and summary text follow the current format's kinds and grammar.
- Keep the stored format key and the API as they are (ADR-0198).
- Add unit tests for the hints and the steps, an end-to-end test of moving through the three formats, and screenshots of each guide.

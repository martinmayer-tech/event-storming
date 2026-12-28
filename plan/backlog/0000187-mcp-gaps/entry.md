---
title: "Backlog Entry: 0000187 - Gaps in the MCP board-building tools"
summary: "The MCP tools can't lay out lanes, batch connectors, or undo lanes, and the summary and token errors say too little."
status: "open"
priority: "high"
theme: "agents"
---
# Backlog Entry: 0000187 - Gaps in the MCP board-building tools

**Source feature:** 0000183-mcp-board-building (bundle 5 trial)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-28

---

## Problem

A Claude Code session built this project's own board through the MCP tools on 2026-12-28. It hit these gaps:

- The timeline layout ignores lanes. `add_stickies` puts every event on one row and has no lane option, so the session set every x and y by hand.
- Undo covers stickies only. Lanes sit outside the batch, so they stay after someone undoes the whole batch.
- Connectors go one at a time. Each needs sticky ids from an earlier call, so a batch can't include its own arrows.
- The board summary leaves out links. It gives only a count of connectors, and it doesn't say which event a hotspot belongs to.
- The token error is unclear. `list_boards` with a board token answers 403 `human-only`, which doesn't say that the tool needs a team token.

## Suggested Action

- `add_stickies` takes a lane per sticky and lays out each lane as its own row in time order.
- One batch holds stickies, lanes, frames, labels, and connectors, and undo removes all of them together.
- Connectors in a batch refer to stickies in the same batch by a client key, so one call builds a whole flow.
- The summary lists each connector's ends and each hotspot's event.
- A board token on a team-only tool gets an error that names the team token and where to create it.

## Pivotal events in the MCP (human, 2026-12-28)

Today an agent marks a pivotal event only with a `pivotal: true` flag on `add_sticky`, `add_stickies`, or `update_sticky`, and the `pivotal_events` prompt guides it. Nothing sets the phase label the new **Pivotal events** lane will hold. The human asked for "a specific option to add a pivotal event".

- An `add_pivotal_event` tool takes the event text, the phase label for the lane, and a place in the timeline. The place is after a given event, or an x position. It creates the domain event, marks it pivotal, and writes the label in one step.
- A `set_pivotal_label` tool renames a phase label, and `update_sticky` with `pivotal: false` removes the event's line and label together.
- Batch adds accept a `pivotalLabel` on an event, so one batch can lay out the phases.
- The board summary lists pivotal events in timeline order with their labels, so an agent can read the phases back.

## Why Deferred

The human filed it after the bundle 5 trial on 2026-12-28. Bundle 6 of the nineteenth goal takes it up.

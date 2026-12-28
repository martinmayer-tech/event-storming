---
title: "Backlog Entry: 0000192 - MCP gaps from bundle 7"
summary: "Four gaps that the bundle 7 live MCP test found in the board-building tools."
status: "open"
priority: "medium"
theme: "mcp"
---
# Backlog Entry: 0000192 - MCP gaps from bundle 7

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-28

---

## Problem

Bundle 7 ran a live MCP test on the deployed app on 2026-12-28. The agent used a board token on the board "Event Storming - Bundle 7 Test". The test passed, and it found four gaps in the tools that 0000191 shipped.

1. In `add_stickies`, the `event` index on a non-event sticky only places the sticky. The server stores no link. The summary then falls back to "nearest by x" for a hotspot given `event`.
2. A glossary sticky in a batch lands above the first lane, at x 0 and y 720. The `add_sticky` description says glossary goes below the flow.
3. `add_pivotal_event` after an event took a column that another lane already used, at x 3840. `arrange_board` fixed it, as its description says. The batch layout treats columns as shared across lanes, but this tool does not.
4. `arrange_board` writes one history entry per moved sticky, 21 entries in the test. The move is not one batch that a person can undo through the MCP. The summary's opportunity list also names no event.

The agent did not check whether undo from the **History** panel removes a batch's lanes, frames, and connectors. The human checks that and the look of the board by eye.

The tools live in `src/agent-mcp/`. ADR-0197 records the batch layout and the tidy-up rules.

## Suggested Action

Store the `event` link for non-event stickies and use it in the summary, also for opportunities. Place glossary stickies below the flow. Make `add_pivotal_event` use a free column across lanes. Write each `arrange_board` call as one undoable batch.

## Why Deferred

The human asked to file the bundle 7 gaps while the nineteenth goal closes. None of them blocked the test.

---
title: "Backlog Entry: 0000188 - Agent changes without forced review"
summary: "Agent batches should land quietly on the board, with undo in the history panel, not a bar that asks the person to review each one."
status: "open"
priority: "high"
theme: "agents"
---
# Backlog Entry: 0000188 - Agent changes without forced review

**Source feature:** 0000183-mcp-board-building (bundle 5 trial)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-28

---

## Problem

When an agent adds stickies, the board shows a bar such as "MM MCP on M5 Mac building Event Storming app board added 40 stickies". It asks the person to keep or undo each batch. The human called it "stupid to force them to acknowledge all changes". Pending stickies also carry a dashed outline until someone keeps them.

## Suggested Action

- Agent batches land on the board as finished work, with no bar and no dashed outline.
- The spark badge on agent stickies stays, so people can still see who wrote what.
- The history panel lists each agent batch with an undo action for the whole batch. Undo there removes everything the batch added.
- A short, non-blocking notice may say that an agent changed the board, and it fades without any click.

## Why Deferred

The human filed it after the bundle 5 trial on 2026-12-28. Bundle 6 of the nineteenth goal takes it up.

---
title: "Backlog Entry: 0000268 - One selection for stickies and items on the page"
summary: "The page keeps stickies and items in two selections, so a person can't align, move, or delete a mix of both in one step."
status: "open"
priority: "medium"
theme: "layout"
---
# Backlog Entry: 0000268 - One selection for stickies and items on the page

**Source feature:** 0000237-connector-styles

**Source phase:** P1

**Deferral source:** story map gap

**Date filed:** 2027-01-02

---

## Problem

The sticky scene and the item tools of ADR-0242 keep their own selections. Selecting an item clears the sticky selection, and the marquee selects only stickies. The Arrange menu of ADR-0246 therefore lines up either stickies or items, never a mix. An agent can lay out both kinds in one `layout_items` call.

## Suggested Action

Let the marquee and shift presses add items and stickies to one selection. Give the selection bar the item actions, and move both kinds in one drag and one undo step.

## Why Deferred

It reworks the sticky press paths, the marquee, the group drag, and the selection bar together. Bundle 3 keeps them as ADR-0189 and ADR-0242 built them.
